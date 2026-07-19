import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen grid place-items-center px-8">
      <div className="card p-10 text-center max-w-md">
        <div className="text-5xl mb-3">🔍</div>
        <h1 className="font-serif text-xl mb-2">找不到这个页面</h1>
        <p className="text-inksoft text-sm mb-6">
          可能是链接过期了——例如项目被重置清空，或地址有误。
        </p>
        <div className="flex gap-2 justify-center">
          <Link href="/" className="btn btn-primary">回首页</Link>
          <Link href="/wiki" className="btn btn-ghost">去 Wiki 选主题</Link>
          <Link href="/workspace" className="btn btn-ghost">我的工作台</Link>
        </div>
      </div>
    </div>
  );
}
