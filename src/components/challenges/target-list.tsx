import type { ChallengeTarget } from "@/domain/content/types";

export function TargetList({ targets }: { targets: ChallengeTarget[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-body">
        <caption className="sr-only">Numeric targets</caption>
        <thead>
          <tr className="border-b border-border text-left">
            <th scope="col" className="px-2 py-1 font-semibold">
              Target
            </th>
            <th scope="col" className="px-2 py-1 font-semibold">
              Value
            </th>
          </tr>
        </thead>
        <tbody>
          {targets.map((target) => (
            <tr key={target.label} className="border-b border-border last:border-0">
              <td className="px-2 py-1">{target.label}</td>
              <td className="px-2 py-1 font-mono text-caption">{target.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
