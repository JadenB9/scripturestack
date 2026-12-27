import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page">
      <div className="page-head">
        <h1>There is no page here</h1>
        <p>The link may be old or mistyped.</p>
      </div>
      <p className="flex flex-wrap gap-x-6">
        <Link href="/" className="link py-2">
          Front page
        </Link>
        <Link href="/books" className="link py-2">
          All books
        </Link>
        <Link href="/analytics/semantic" className="link py-2">
          Search
        </Link>
      </p>
    </div>
  );
}
