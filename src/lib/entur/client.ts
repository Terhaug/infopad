import "server-only";
import { DEPARTURES_PER_STOP, REFRESH, STOPS } from "@/config/infopad";
import { cachedFetch } from "@/lib/cached-fetch";
import { enturClientName } from "@/lib/env";
import { selectDepartures, type RawQuay, type StopDepartures } from "./departures";

const ENDPOINT = "https://api.entur.io/journey-planner/v3/graphql";
export const DEPARTURES_TAG = "departures";

const QUERY = /* GraphQL */ `
  query Departures($ids: [String]!) {
    quays(ids: $ids) {
      id
      estimatedCalls(numberOfDepartures: 20, timeRange: 43200, includeCancelledTrips: true) {
        aimedDepartureTime
        expectedDepartureTime
        realtime
        cancellation
        destinationDisplay {
          frontText
        }
        serviceJourney {
          id
          line {
            publicCode
            transportMode
          }
        }
      }
    }
  }
`;

export type DeparturesResult = {
  stops: StopDepartures[];
  /** When Entur produced the data (response Date header). */
  fetchedAt: string;
};

/**
 * One request for all configured quays. Cached in Next's fetch cache (persists across
 * serverless instances on Vercel) for REFRESH.departuresSeconds, tag DEPARTURES_TAG.
 */
export async function getDepartures(now: Date): Promise<DeparturesResult> {
  const ids = STOPS.flatMap((stop) => stop.quays.map((q) => q.id));
  const res = await cachedFetch(
    ENDPOINT,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "ET-Client-Name": enturClientName() },
      body: JSON.stringify({ query: QUERY, variables: { ids } }),
    },
    { revalidate: REFRESH.departuresSeconds, tags: [DEPARTURES_TAG] },
  );
  if (!res.ok) throw new Error(`Entur responded ${res.status}`);

  const json = (await res.json()) as { data?: { quays: (RawQuay | null)[] }; errors?: unknown };
  if (!json.data) throw new Error("Entur returned no data");
  const quays = json.data.quays.filter((q): q is RawQuay => q !== null);

  return {
    stops: STOPS.map((stop) => ({
      stopId: stop.id,
      name: stop.name,
      mode: stop.mode,
      departures: selectDepartures(quays, stop, now, DEPARTURES_PER_STOP),
    })),
    fetchedAt: new Date(res.headers.get("date") ?? now).toISOString(),
  };
}
