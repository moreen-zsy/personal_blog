import type { RouteRecordRaw } from "vue-router";
import Anime from "./Anime.vue";
import HomePage from "../views/HomePage.vue";

export const routes: RouteRecordRaw[] = [
  {
    path: "/",
    component: HomePage,
    name: "home",
    children: [],
  },
  {
    path: "/test",
    component: Anime,
  },
];
