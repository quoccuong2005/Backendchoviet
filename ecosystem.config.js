module.exports = {
  apps: [
    {
      name: "be-eco-api",      // Tiến trình 1: Chạy API
      script: "npm",
      args: "run start",       // Lệnh start API NestJS của bạn
      env: {
        NODE_ENV: "production",
      }
    },
    {
      name: "be-eco-worker",   // Tiến trình 2: Chạy Worker BullMQ
      script: "npm",
      args: "run start:worker",// Lệnh start worker bạn vừa thêm vào package.json
      env: {
        NODE_ENV: "production",
      }
    }
  ]
};