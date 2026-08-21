const swaggerAutogen = require('swagger-autogen')();

const doc = {
  info: {
    title: '个人博客 API',
    description: '个人博客系统后端接口文档',
    version: '1.0.0',
  },
  host: 'localhost:4599',
  basePath: '/api',
  schemes: ['http'],
  consumes: ['application/json'],
  produces: ['application/json'],
  securityDefinitions: {
    bearerAuth: {
      type: 'apiKey',
      in: 'header',
      name: 'Authorization',
      description: '请输入 JWT Token，格式: Bearer <token>',
    },
  },
  definitions: {
    ApiResponse: {
      code: 0,
      message: 'success',
      data: {},
      pagination: {
        page: 1,
        pageSize: 10,
        total: 100,
      },
    },
    LoginDto: {
      username: 'admin',
      password: '123456',
    },
    RegisterDto: {
      username: 'testuser',
      password: '123456',
      nickname: '测试用户',
      email: 'test@example.com',
    },
    CreateArticleDto: {
      title: '文章标题',
      content: 'Markdown 内容',
      summary: '摘要',
      coverImage: 'https://example.com/cover.jpg',
      categoryId: 1,
      tagIds: [1, 2],
      status: 1,
      isTop: 0,
      isRecommend: 0,
    },
    CreateCategoryDto: {
      name: '技术',
      description: '技术文章',
      icon: 'code',
      parentId: null,
      sortOrder: 0,
    },
    CreateTagDto: {
      name: 'JavaScript',
      color: '#f7df1e',
    },
    CreateCommentDto: {
      articleId: 1,
      content: '评论内容',
      parentId: null,
      nickname: '游客',
      email: 'guest@example.com',
      website: 'https://example.com',
    },
    CreateLinkDto: {
      name: '示例网站',
      url: 'https://example.com',
      logo: 'https://example.com/logo.png',
      description: '描述',
      sortOrder: 0,
    },
  },
};

const outputFile = './swagger.json';
const endpointsFiles = [
  './src/routes/auth.ts',
  './src/routes/article.ts',
  './src/routes/category.ts',
  './src/routes/tag.ts',
  './src/routes/comment.ts',
  './src/routes/link.ts',
  './src/routes/upload.ts',
  './src/routes/siteConfig.ts',
  './src/routes/user.ts',
];

swaggerAutogen(outputFile, endpointsFiles, doc);
