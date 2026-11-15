import type { RouteRecordRaw } from "vue-router";
import Anime from "./Anime.vue";
import HomePage from "@/views/landPage/index.vue";
import bookShelfHome from "../views/bookShelf/index.vue";
/**
 * ### 管理后端页面
 * 1. admin 管理端首页
 * 2. admin/email
 *
 * ### 个人书架页面
 * 1. bookShelf/
 * 2. bookShelf/article/:slug
 * 3. bookShelf/article/:slug/**.md
 * 4. bookShelf/user/:id
 */
export const routes: RouteRecordRaw[] = [
  {
    path: "",
    component: HomePage,
    name: "landPage",
  },

  {
    path: "/bookShelf",
    component: () => import("../layouts/bookShelf/index.vue"),
    meta: {
      title: "书栈",
    },
    children: [
      {
        path: "",
        component: bookShelfHome,
      },
      {
        path: "user/:id",
        component: () => import("../views/bookShelf/user.vue"),
      },
      {
        path: "article/:slug",
        component: () => import("../views/bookShelf/article.vue"),
      },
    ],
  },

  {
    path: "/admin",
    component: () => import("../views/admin/index.vue"),
  },
  {
    path: "/test",
    component: () => import("../test/index.vue"),
    children: [
      { path: "anime/01-basic", component: () => import("../test/01-basic-animation.vue") },
      { path: "anime/02-timeline", component: () => import("../test/02-timeline.vue") },
      { path: "anime/03-keyframes", component: () => import("../test/03-keyframes.vue") },
      { path: "anime/04-stagger", component: () => import("../test/04-stagger.vue") },
      { path: "anime/05-draggable", component: () => import("../test/05-draggable.vue") },
      { path: "anime/06-easings", component: () => import("../test/06-easings.vue") },
      { path: "anime/07-svg", component: () => import("../test/07-svg-animation.vue") },
      { path: "anime/08-layout", component: () => import("../test/08-layout-animation.vue") },
    ],
  },
  {
    path: "/:pathMatch(.*)*",
    component: () => import("../views/errors/notFound.vue"),
  },
];
