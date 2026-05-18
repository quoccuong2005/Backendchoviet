import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { slugify } from '@/shared/utils/format.util';
import { Content } from './entities/content.schema';
import { ContentStatus } from './types/content-status.enum';
import { CreateContentDto } from './dto/create-content.dto';
import { UpdateContentDto } from './dto/update-content.dto';
import { FilterContentDto } from './dto/filter-content.dto';
import type { ContentsRepositoryInterface } from './interfaces/contents.repository.interface';

@Injectable()
export class ContentsService {
  constructor(
    @Inject('ContentsRepositoryInterface')
    private readonly contents_repository: ContentsRepositoryInterface,
  ) {}

  async createContent(dto: CreateContentDto): Promise<Content> {
    const status = dto.status ?? ContentStatus.DRAFT;
    const baseSlug = this.normalizeSlug(dto.slug?.trim() || dto.title);
    const slug = await this.ensureUniqueSlug(baseSlug);

    const payload: Partial<Content> = {
      title: dto.title,
      slug,
      summary: dto.summary,
      content: dto.content,
      cover_image_url: dto.cover_image_url,
      status,
    };

    if (dto.is_featured !== undefined) {
      payload.is_featured = dto.is_featured ? 1 : 0;
    }

    if (status === ContentStatus.PUBLISHED) {
      payload.published_at = dto.published_at
        ? new Date(dto.published_at)
        : new Date();
    }

    return this.contents_repository.create(payload);
  }

  async updateContent(id: string, dto: UpdateContentDto): Promise<Content> {
    const content = await this.contents_repository.findById(id);
    if (!content) throw new NotFoundException(`Content #${id} not found`);

    const patch: Partial<Content> = {};

    if (dto.title !== undefined) patch.title = dto.title;
    if (dto.summary !== undefined) patch.summary = dto.summary;
    if (dto.content !== undefined) patch.content = dto.content;
    if (dto.cover_image_url !== undefined)
      patch.cover_image_url = dto.cover_image_url;
    if (dto.status !== undefined) patch.status = dto.status;
    if (dto.published_at !== undefined)
      patch.published_at = new Date(dto.published_at);
    if (dto.is_featured !== undefined)
      patch.is_featured = dto.is_featured ? 1 : 0;

    if (dto.slug !== undefined || dto.title !== undefined) {
      const baseSlug = this.normalizeSlug(
        dto.slug ?? dto.title ?? content.title,
      );
      const slug = await this.ensureUniqueSlug(baseSlug, id);
      patch.slug = slug;
    }

    if (
      dto.status === ContentStatus.PUBLISHED &&
      dto.published_at === undefined
    ) {
      patch.published_at = content.published_at ?? new Date();
    }

    if (dto.status === ContentStatus.DRAFT) {
      patch.published_at = null;
    }

    const updated = await this.contents_repository.updateById(id, patch);
    if (!updated) throw new NotFoundException(`Content #${id} not found`);
    return updated;
  }

  async getAdminList(filters: FilterContentDto) {
    return this.contents_repository.findAllWithFilters(filters);
  }

  async getPublicList(filters: FilterContentDto) {
    return this.contents_repository.findPublicWithFilters(filters);
  }

  async getAdminDetail(id: string): Promise<Content> {
    const content = await this.contents_repository.findById(id);
    if (!content) throw new NotFoundException(`Content #${id} not found`);
    return content;
  }

  async getPublicDetail(slug: string): Promise<Content> {
    const content = await this.contents_repository.findPublicBySlug(slug);
    if (!content) throw new NotFoundException('Content not found');
    return content;
  }

  async deleteContent(id: string): Promise<void> {
    const content = await this.contents_repository.findById(id);
    if (!content) throw new NotFoundException(`Content #${id} not found`);
    await this.contents_repository.softDelete(id);
  }

  private normalizeSlug(input: string): string {
    const slug = slugify(input || '');
    if (!slug) {
      throw new BadRequestException('Invalid slug');
    }
    return slug;
  }

  private async ensureUniqueSlug(
    baseSlug: string,
    excludeId?: string,
  ): Promise<string> {
    let slug = baseSlug;
    let counter = 1;

    while (true) {
      const existing = await this.contents_repository.findBySlug(slug);
      if (!existing) return slug;
      const existingId =
        (existing as { id?: string }).id ??
        (existing as { _id?: { toString(): string } })._id?.toString();
      if (excludeId && existingId === excludeId) return slug;
      slug = `${baseSlug}-${counter}`;
      counter += 1;
    }
  }
}
