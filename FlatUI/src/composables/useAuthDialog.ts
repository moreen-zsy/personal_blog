/**
 * 全局登录/注册弹窗状态
 *
 * AuthDialog 只在 SiteNav（layout 层）挂载一次，
 * 首页 hero、其他页面通过这里打开同一个弹窗。
 */
import { ref } from "vue";

const authDialogOpen = ref(false);

export function useAuthDialog() {
  return { open: authDialogOpen };
}
