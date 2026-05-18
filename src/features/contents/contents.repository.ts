import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Content, ContentDocument } from './entities/content.schema';
import { ContentsRepositoryInterface } from './interfaces/contents.repository.interface';
import {
  ContentSortField,
  FilterContentDto,
  SortOrder,
} from './dto/filter-content.dto';
import { ContentStatus } from './types/content-status.enum';

@Injectable()
export class ContentsRepository implements ContentsRepositoryInterface {
  constructor(
    @InjectModel(Content.name)
    private readonly contents_model: Model<ContentDocument>,
  ) {}

  async create(data: Partial<Content>): Promise<ContentDocument> {
    return this.contents_model.create(data);
  }

  async findById(id: string): Promise<Content | null> {
    return this.contents_model.findById(id).exec();
  }

  async updateById(
    id: string,
    data: Partial<Content>,
  ): Promise<Content | null> {
    return this.contents_model
      .findByIdAndUpdate(id, data, { new: true })
      .exec();
  }

  async softDelete(id: string): Promise<boolean> {
    const result = await this.contents_model
      .updateOne(
        { _id: id },
        { $set: { is_deleted: 1, deleted_at: new Date() } },
      )
      .exec();
    const modified =
      'modifiedCount' in result
        ? result.modifiedCount
        : (result as { nModified?: number }).nModified;
    return (modified ?? 0) > 0;
  }

  async findBySlug(slug: string): Promise<Content | null> {
    return this.contents_model.findOne({ slug }).exec();
  }

  async findPublicBySlug(slug: string): Promise<Content | null> {
    const now = new Date();
    return this.contents_model
      .findOne({
        slug,
        is_deleted: { $ne: 1 },
        status: ContentStatus.PUBLISHED,
        $or: [{ published_at: null }, { published_at: { $lte: now } }],
      })
      .exec();
  }

  async findAllWithFilters(
    filters: FilterContentDto,
  ): Promise<{ data: Content[]; total: number }> {
    const filter: Record<string, unknown> = {
      is_deleted: { $ne: 1 },
    };

    if (filters.keyword) {
      const keyword = this.escapeRegExp(filters.keyword.trim());
      const regex = new RegExp(keyword, 'i');
      filter.$or = [{ title: regex }, { summary: regex }];
    }

    if (filters.status) {
      filter.status = filters.status;
    }

    if (filters.is_featured !== undefined) {
      filter.is_featured = filters.is_featured ? 1 : 0;
    }

    const sortField = filters.sort ?? ContentSortField.CREATED_AT;
    const sortOrder = filters.order ?? SortOrder.DESC;
    const sortKey =
      sortField === ContentSortField.ID ? '_id' : (sortField as string);
    const sortValue = sortOrder === SortOrder.ASC ? 1 : -1;

    const [data, total] = await Promise.all([
      this.contents_model
        .find(filter)
        .sort({ [sortKey]: sortValue })
        .skip(filters.skip)
        .limit(filters.limit ?? 0)
        .exec(),
      this.contents_model.countDocuments(filter).exec(),
    ]);

    return { data, total };
  }

  async findPublicWithFilters(
    filters: FilterContentDto,
  ): Promise<{ data: Content[]; total: number }> {
    const now = new Date();
    const filter: Record<string, unknown> = {
      is_deleted: { $ne: 1 },
      status: ContentStatus.PUBLISHED,
      $and: [
        { $or: [{ published_at: null }, { published_at: { $lte: now } }] },
      ],
    };

    if (filters.keyword) {
      const keyword = this.escapeRegExp(filters.keyword.trim());
      const regex = new RegExp(keyword, 'i');
      (filter.$and as Array<Record<string, unknown>>).push({
        $or: [{ title: regex }, { summary: regex }],
      });
    }

    if (filters.is_featured !== undefined) {
      filter.is_featured = filters.is_featured ? 1 : 0;
    }

    const sortField = filters.sort ?? ContentSortField.PUBLISHED_AT;
    const sortOrder = filters.order ?? SortOrder.DESC;
    const sortKey =
      sortField === ContentSortField.ID ? '_id' : (sortField as string);
    const sortValue = sortOrder === SortOrder.ASC ? 1 : -1;

    const [data, total] = await Promise.all([
      this.contents_model
        .find(filter)
        .sort({ [sortKey]: sortValue })
        .skip(filters.skip)
        .limit(filters.limit ?? 0)
        .exec(),
      this.contents_model.countDocuments(filter).exec(),
    ]);

    return { data, total };
  }

  private escapeRegExp(input: string): string {
    return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
