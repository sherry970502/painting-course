import { redirect } from "next/navigation";

// 创作台已合并到落地页，/new 重定向到首页
export default function NewRedirect() {
  redirect("/");
}
