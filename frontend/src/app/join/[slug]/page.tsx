"use client";

import { useState, useEffect, FormEvent } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { getWaitlistInfo, joinWaitlist, getLeaderboard, type WaitlistInfo, type LeaderboardEntry } from "@/lib/api";

export default function JoinWaitlistPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const slug = params.slug as string;
  const refCode = searchParams.get("ref") || undefined;

  const [info, setInfo] = useState<WaitlistInfo | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Result state after joining
  const [joined, setJoined] = useState(false);
  const [referralLink, setReferralLink] = useState("");
  const [position, setPosition] = useState(0);

  useEffect(() => {
    if (!slug) return;

    Promise.all([
      getWaitlistInfo(slug).catch(() => null),
      getLeaderboard(slug).catch(() => null),
    ]).then(([infoData, lbData]) => {
      if (!infoData) {
        setNotFound(true);
      } else {
        setInfo(infoData);
      }
      if (lbData) {
        setLeaderboard(lbData.leaderboard);
      }
      setPageLoading(false);
    });
  }, [slug]);

  const handleJoin = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await joinWaitlist(slug, email, refCode);
      setJoined(true);
      setReferralLink(data.referral_link);
      setPosition(data.position);

      // Refresh leaderboard
      const lbData = await getLeaderboard(slug).catch(() => null);
      if (lbData) setLeaderboard(lbData.leaderboard);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to join");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(referralLink);
  };

  if (pageLoading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <p className="text-gray-400">Loading...</p>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="text-center">
          <h1 className="mb-2 text-2xl font-bold text-gray-900">Waitlist not found</h1>
          <p className="text-gray-500">This project doesn&apos;t exist or has been removed.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      {/* Project Header */}
      <div className="mb-10 text-center">
        {info?.project.logo_url && (
          <img
            src={info.project.logo_url}
            alt={info.project.name}
            className="mx-auto mb-4 h-16 w-16 rounded-xl object-contain"
          />
        )}
        <h1 className="mb-2 text-3xl font-extrabold text-gray-900">{info?.project.name}</h1>
        <p className="text-gray-500">{info?.project.description}</p>
        <p className="mt-3 text-sm text-gray-400">
          <span className="font-semibold text-brand-600">{info?.total_signups.toLocaleString()}</span> people on the waitlist
        </p>
      </div>

      {/* Signup / Success */}
      {!joined ? (
        <form onSubmit={handleJoin} className="mx-auto max-w-md">
          {refCode && (
            <div className="mb-4 rounded-lg bg-brand-50 px-4 py-3 text-center text-sm text-brand-700">
              You were referred by a friend! Join now to claim your spot.
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
          )}

          <div className="flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="flex-1 rounded-lg border border-gray-300 px-4 py-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              placeholder="Enter your email"
            />
            <button
              type="submit"
              disabled={loading}
              className="shrink-0 rounded-lg bg-brand-600 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {loading ? "Joining..." : "Join Waitlist"}
            </button>
          </div>
        </form>
      ) : (
        <div className="mx-auto max-w-md rounded-xl border border-green-200 bg-green-50 p-6 text-center">
          <div className="mb-3 text-3xl">🎉</div>
          <h2 className="mb-2 text-lg font-bold text-gray-900">You&apos;re on the list!</h2>
          <p className="mb-1 text-sm text-gray-600">
            Your position: <span className="font-bold text-brand-600">#{position}</span>
          </p>
          <p className="mb-4 text-sm text-gray-500">
            Share your referral link to move up the queue!
          </p>

          <div className="rounded-lg bg-white p-3">
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-gray-400">Your referral link</p>
            <div className="flex items-center gap-2">
              <input
                readOnly
                value={referralLink}
                className="flex-1 rounded border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700"
              />
              <button
                onClick={handleCopy}
                className="shrink-0 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
              >
                Copy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Leaderboard */}
      {leaderboard.length > 0 && (
        <div className="mt-12">
          <h2 className="mb-4 text-center text-lg font-bold text-gray-900">🏆 Top Referrers</h2>
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500">Rank</th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500">User</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500">Referrals</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((entry) => (
                  <tr key={entry.rank} className="border-t border-gray-50">
                    <td className="px-4 py-3 font-bold text-gray-700">
                      {entry.rank <= 3 ? ["🥇", "🥈", "🥉"][entry.rank - 1] : `#${entry.rank}`}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{entry.email}</td>
                    <td className="px-4 py-3 text-right font-semibold text-brand-600">{entry.referral_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Footer */}
      <p className="mt-12 text-center text-xs text-gray-400">
        Powered by <span className="font-medium text-brand-600">LaunchList</span>
      </p>
    </div>
  );
}
