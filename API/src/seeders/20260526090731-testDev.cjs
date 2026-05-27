"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();

    // 1. 插入分类
    await queryInterface.bulkInsert("categories", [
      {
        name: "技术",
        slug: "tech",
        description: "技术文章分享",
        icon: "💻",
        sort_order: 0,
        article_count: 2,
        parent_id: null,
        created_at: now,
        updated_at: now,
      },
      {
        name: "生活",
        slug: "life",
        description: "生活随笔记录",
        icon: "📝",
        sort_order: 1,
        article_count: 1,
        parent_id: null,
        created_at: now,
        updated_at: now,
      },
      {
        name: "前端",
        slug: "frontend",
        description: "前端开发相关",
        icon: "🎨",
        sort_order: 0,
        article_count: 1,
        parent_id: 1,
        created_at: now,
        updated_at: now,
      },
    ]);

    // 2. 插入标签
    await queryInterface.bulkInsert("tags", [
      {
        name: "JavaScript",
        slug: "javascript",
        color: "#f7df1e",
        article_count: 1,
        created_at: now,
        updated_at: now,
      },
      {
        name: "Vue",
        slug: "vue",
        color: "#42b883",
        article_count: 1,
        created_at: now,
        updated_at: now,
      },
      {
        name: "Node.js",
        slug: "nodejs",
        color: "#339933",
        article_count: 1,
        created_at: now,
        updated_at: now,
      },
      {
        name: "生活感悟",
        slug: "life-thoughts",
        color: "#ff6b6b",
        article_count: 1,
        created_at: now,
        updated_at: now,
      },
    ]);

    // 3. 插入用户（密码是 bcrypt 加密的 'admin123'）
    await queryInterface.bulkInsert("users", [
      {
        username: "admin",
        password:
          "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy",
        nickname: "管理员",
        email: "admin@example.com",
        avatar: null,
        bio: "博客管理员",
        role: 0,
        status: 1,
        last_login_at: now,
        last_login_ip: "127.0.0.1",
        created_at: now,
        updated_at: now,
      },
      {
        username: "moreen",
        password:
          "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy",
        nickname: "Moreen",
        email: "moreen@example.com",
        avatar: null,
        bio: "热爱编程的开发者",
        role: 1,
        status: 1,
        last_login_at: now,
        last_login_ip: "127.0.0.1",
        created_at: now,
        updated_at: now,
      },
    ]);

    // 4. 插入文章
    await queryInterface.bulkInsert("articles", [
      {
        title: "欢迎使用个人博客系统",
        slug: "welcome-to-blog",
        summary: "这是一篇示例文章，介绍博客系统的基本功能。",
        content:
          "# 欢迎使用\n\n这是一篇示例文章，支持 Markdown 格式。\n\n## 功能特性\n\n- 文章管理\n- 分类标签\n- 评论系统\n- 友链管理\n",
        html_content:
          "<h1>欢迎使用</h1><p>这是一篇示例文章，支持 Markdown 格式。</p>",
        cover_image: null,
        category_id: 1,
        author_id: 1,
        view_count: 128,
        like_count: 10,
        comment_count: 2,
        is_top: 1,
        is_recommend: 1,
        status: 1,
        published_at: now,
        created_at: now,
        updated_at: now,
      },
      {
        title: "Vue3 组合式 API 入门",
        slug: "vue3-composition-api",
        summary: "介绍 Vue3 组合式 API 的基本用法和最佳实践。",
        content:
          "# Vue3 组合式 API\n\n## setup 函数\n\n```vue\n<script setup>\nimport { ref, onMounted } from 'vue'\n\nconst count = ref(0)\n</script>\n```\n",
        html_content:
          "<h1>Vue3 组合式 API</h1><p>介绍 Vue3 组合式 API 的基本用法。</p>",
        cover_image: null,
        category_id: 3,
        author_id: 2,
        view_count: 256,
        like_count: 25,
        comment_count: 1,
        is_top: 0,
        is_recommend: 1,
        status: 1,
        published_at: now,
        created_at: now,
        updated_at: now,
      },
      {
        title: "我的第一篇生活随笔",
        slug: "my-first-life-essay",
        summary: "记录生活中的点滴感悟。",
        content: "# 生活随笔\n\n今天天气不错，想写点什么...\n",
        html_content: "<h1>生活随笔</h1><p>今天天气不错，想写点什么...</p>",
        cover_image: null,
        category_id: 2,
        author_id: 2,
        view_count: 50,
        like_count: 5,
        comment_count: 0,
        is_top: 0,
        is_recommend: 0,
        status: 1,
        published_at: now,
        created_at: now,
        updated_at: now,
      },
    ]);

    // 5. 插入文章标签关联
    await queryInterface.bulkInsert("article_tags", [
      { article_id: 1, tag_id: 3, created_at: now },
      { article_id: 2, tag_id: 1, created_at: now },
      { article_id: 2, tag_id: 2, created_at: now },
      { article_id: 3, tag_id: 4, created_at: now },
    ]);

    // 6. 插入评论
    await queryInterface.bulkInsert("comments", [
      {
        article_id: 1,
        parent_id: null,
        user_id: 2,
        nickname: null,
        email: null,
        website: null,
        content: "博客做得很不错！",
        ip_address: "127.0.0.1",
        user_agent: "Mozilla/5.0",
        status: 1,
        created_at: now,
        updated_at: now,
      },
      {
        article_id: 1,
        parent_id: 1,
        user_id: 1,
        nickname: null,
        email: null,
        website: null,
        content: "谢谢支持！",
        ip_address: "127.0.0.1",
        user_agent: "Mozilla/5.0",
        status: 1,
        created_at: now,
        updated_at: now,
      },
      {
        article_id: 2,
        parent_id: null,
        user_id: null,
        nickname: "游客小明",
        email: "xiaoming@example.com",
        website: "https://example.com",
        content: "写得很详细，学到了！",
        ip_address: "192.168.1.1",
        user_agent: "Mozilla/5.0",
        status: 1,
        created_at: now,
        updated_at: now,
      },
    ]);

    // 7. 插入友链
    await queryInterface.bulkInsert("links", [
      {
        name: "GitHub",
        url: "https://github.com",
        logo: null,
        description: "代码托管平台",
        sort_order: 0,
        status: 1,
        created_at: now,
        updated_at: now,
      },
      {
        name: "Vue.js",
        url: "https://vuejs.org",
        logo: null,
        description: "渐进式 JavaScript 框架",
        sort_order: 1,
        status: 1,
        created_at: now,
        updated_at: now,
      },
    ]);

    // 8. 插入站点配置
    await queryInterface.bulkInsert("site_configs", [
      {
        config_key: "site_name",
        config_value: "我的博客",
        description: "站点名称",
        created_at: now,
        updated_at: now,
      },
      {
        config_key: "site_description",
        config_value: "一个简洁的个人博客系统",
        description: "站点描述",
        created_at: now,
        updated_at: now,
      },
      {
        config_key: "site_logo",
        config_value: "",
        description: "站点Logo",
        created_at: now,
        updated_at: now,
      },
      {
        config_key: "site_favicon",
        config_value: "",
        description: "站点图标",
        created_at: now,
        updated_at: now,
      },
      {
        config_key: "site_icp",
        config_value: "",
        description: "ICP备案号",
        created_at: now,
        updated_at: now,
      },
      {
        config_key: "seo_keywords",
        config_value: "博客,技术,生活",
        description: "SEO关键词",
        created_at: now,
        updated_at: now,
      },
      {
        config_key: "seo_description",
        config_value: "分享技术与生活",
        description: "SEO描述",
        created_at: now,
        updated_at: now,
      },
      {
        config_key: "comment_audit",
        config_value: "true",
        description: "评论是否需要审核",
        created_at: now,
        updated_at: now,
      },
      {
        config_key: "allow_register",
        config_value: "false",
        description: "是否允许注册",
        created_at: now,
        updated_at: now,
      },
      {
        config_key: "article_page_size",
        config_value: "10",
        description: "文章每页数量",
        created_at: now,
        updated_at: now,
      },
      {
        config_key: "comment_page_size",
        config_value: "20",
        description: "评论每页数量",
        created_at: now,
        updated_at: now,
      },
    ]);
  },

  async down(queryInterface, Sequelize) {
    // 按相反顺序删除，避免外键约束冲突
    await queryInterface.bulkDelete("site_configs", null, {});
    await queryInterface.bulkDelete("links", null, {});
    await queryInterface.bulkDelete("comments", null, {});
    await queryInterface.bulkDelete("article_tags", null, {});
    await queryInterface.bulkDelete("articles", null, {});
    await queryInterface.bulkDelete("users", null, {});
    await queryInterface.bulkDelete("tags", null, {});
    await queryInterface.bulkDelete("categories", null, {});
  },
};
