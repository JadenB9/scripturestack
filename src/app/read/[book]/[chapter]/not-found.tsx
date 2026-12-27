import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page">
      <div className="page-head">
        <h1>No such chapter</h1>
        <p>The book name or the chapter number in the address doesn’t match anything in the Bible.</p>
      </div>
      <Link href="/books" className="link">
        Pick a book
      </Link>
    </div>
  );
}
