/** Jest 配置：ts-jest 编译（与运行时一致，tsc 语义，含装饰器元数据） */
module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  roots: ["<rootDir>/src", "<rootDir>/test"],
  testMatch: ["**/*.spec.ts", "**/*.e2e-spec.ts"],
  moduleNameMapper: {
    // 源码以 ESM 风格书写相对导入（带 .js 后缀），jest 解析时去掉后缀映射回 .ts
    "^(\\.{1,2}/.*)\\.js$": "$1",
    // meilisearch 只有 ESM 产物，Jest 无法解析；测试使用桩实现
    "^meilisearch$": "<rootDir>/test/mocks/meilisearch.mock.ts",
    // @nestjs/cache-manager 只有 ESM 产物，Jest 无法解析；桩实现保持相同语义
    "^@nestjs/cache-manager$": "<rootDir>/test/mocks/nestjs-cache-manager.mock.ts",
  },
  transform: {
    "^.+\\.ts$": ["ts-jest", { tsconfig: "<rootDir>/tsconfig.json" }],
  },
  moduleFileExtensions: ["ts", "js", "cjs", "json", "node"],
  collectCoverageFrom: ["src/common/**/*.ts", "src/modules/**/*.ts"],
  coverageDirectory: "coverage",
};
