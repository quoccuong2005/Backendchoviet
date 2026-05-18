import { Content, ContentDocument } from '../entities/content.schema';
import { FilterContentDto } from '../dto/filter-content.dto';

export interface ContentsRepositoryInterface {
  create(data: Partial<Content>): Promise<ContentDocument>;
  findById(id: string): Promise<Content | null>;
  updateById(id: string, data: Partial<Content>): Promise<Content | null>;
  softDelete(id: string): Promise<boolean>;
  findBySlug(slug: string): Promise<Content | null>;
  findPublicBySlug(slug: string): Promise<Content | null>;
  findAllWithFilters(
    filters: FilterContentDto,
  ): Promise<{ data: Content[]; total: number }>;
  findPublicWithFilters(
    filters: FilterContentDto,
  ): Promise<{ data: Content[]; total: number }>;
}
