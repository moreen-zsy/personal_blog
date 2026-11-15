import type { RouteRecordRaw } from "vue-router";
import HomeView from "@/views/HomeView.vue";
import AppLayout from "@/layouts/AppLayout.vue";
import ShelfView from "@/views/ShelfView.vue";
import ArticlesView from "@/views/articles/ArticlesView.vue";
import ArticleReaderView from "@/views/articles/ArticleReaderView.vue";
import ProfileView from "@/views/users/ProfileView.vue";
import BookDetailView from "@/views/books/BookDetailView.vue";
import BookChapterView from "@/views/books/BookChapterView.vue";
import MeArticlesView from "@/views/me/MeArticlesView.vue";
import ArticleEditorView from "@/views/me/ArticleEditorView.vue";
import MeBooksView from "@/views/me/MeBooksView.vue";
import AdminView from "@/views/admin/AdminView.vue";
import AdminBooksView from "@/views/admin/AdminBooksView.vue";
import AdminTaxonomyView from "@/views/admin/AdminTaxonomyView.vue";
import BookApiTestView from "@/views/dev/BookApiTestView.vue";

const routes: RouteRecordRaw[] = [
  {
    path: "/",
    component: AppLayout, //当前路由出口
    children: [
      // layout中子路由出口
      { path: "", component: HomeView },
      { path: "shelf", component: ShelfView },
      { path: "articles", component: ArticlesView },
      // 点击列表直接进入阅读页（无独立详情页，旧 /articles/:id 重定向过来）
      { path: "articles/:id/read", component: ArticleReaderView },
      { path: "articles/:id", redirect: (to) => ({ path: `/articles/${to.params.id}/read` }) },
      { path: "books/:id", component: BookDetailView },
      { path: "books/:id/chapters/:chapterId", component: BookChapterView },
      { path: "me", component: ProfileView },
      { path: "me/articles", component: MeArticlesView },
      { path: "me/articles/new", component: ArticleEditorView },
      { path: "me/articles/:id/edit", component: ArticleEditorView },
      { path: "me/books", component: MeBooksView },
      { path: "admin", component: AdminView },
      // 管理员文章管理复用个人文章管理页：后端对管理员返回全部作者
      { path: "admin/articles", component: MeArticlesView },
      { path: "admin/articles/new", component: ArticleEditorView },
      { path: "admin/articles/:id/edit", component: ArticleEditorView },
      { path: "admin/books", component: AdminBooksView },
      { path: "admin/taxonomy", component: AdminTaxonomyView },
      // 书籍 API 联调页（开发用）
      { path: "dev/books", component: BookApiTestView },
    ] as RouteRecordRaw[],
  },
];

export default routes;
