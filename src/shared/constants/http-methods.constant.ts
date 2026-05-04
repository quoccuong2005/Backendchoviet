export const HTTP_METHODS = ['GET', 'POST', 'PATCH', 'DELETE', 'PUT'] as const;
export type HttpMethod = (typeof HTTP_METHODS)[number];

// Sử dụng trong Swagger khi tạo Permission:
// @ApiProperty({ enum: HTTP_METHODS })
// method: HttpMethod;
