import { NestFactory, Reflector } from '@nestjs/core';
import {
  ClassSerializerInterceptor,
  RequestMethod,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as net from 'net';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './shared/filters/global-exception.filter';
import { ResponseTransformInterceptor } from './shared/interceptors/response-transform.interceptor';

async function findAvailablePort(startPort: number): Promise<number> {
  let port = startPort;
  const maxAttempts = 50;

  for (let i = 0; i < maxAttempts; i++) {
    try {
      await new Promise<void>((resolve, reject) => {
        const server = net.createServer();
        server.listen(port, () => {
          server.close();
          resolve();
        });
        server.on('error', reject);
      });
      return port;
    } catch (err: any) {
      if (err.code === 'EADDRINUSE') {
        port++;
        continue;
      }
      throw err;
    }
  }

  throw new Error(
    `Could not find available port after ${maxAttempts} attempts`,
  );
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors();

  app.setGlobalPrefix('api', {
    exclude: [{ path: 'vnp_return', method: RequestMethod.GET }],
  });
  app.enableVersioning({
    type: VersioningType.URI,
    // NestJS mặc định đã có prefix: 'v' rồi nên không cần khai báo
    defaultVersion: '1', // Mặc định tất cả API không khai báo @Version đều là v1
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Loại bỏ các thuộc tính không được định nghĩa trong DTO
      forbidNonWhitelisted: true, // Ném lỗi nếu có thuộc tính không được định nghĩa trong DTO
      transform: true, // Tự động chuyển đổi payload thành các kiểu dữ liệu được định nghĩa trong DTO
    }),
  );

  app.useGlobalFilters(new GlobalExceptionFilter());

  const reflector = app.get(Reflector);
  app.useGlobalInterceptors(
    new ResponseTransformInterceptor(reflector),
    new ClassSerializerInterceptor(reflector, {
      enableCircularCheck: true,
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('UDU Ecommerce API')
    .setDescription('Backend API for UDU Ecommerce platform')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/v1/docs', app, document);

  const startPort = Number(process.env.PORT ?? 3000);
  const port = await findAvailablePort(startPort);

  await app.listen(port);
  console.log(`Application running on http://localhost:${port}`);
  console.log(`Swagger docs: http://localhost:${port}/api/v1/docs`);
}
bootstrap().catch((err) => {
  console.error('Error starting application:', err);
  process.exit(1);
});
