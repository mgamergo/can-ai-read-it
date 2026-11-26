import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap progress">
      <h1 style={{ fontSize: "clamp(48px, 8vw, 96px)" }}>Nothing to read here</h1>
      <p className="muted">This Site isn&rsquo;t on the leaderboard yet. Check it yourself and it can join.</p>
      <Link className="btn" href="/#lookup">
        Check a site
      </Link>
    </div>
  );
}
