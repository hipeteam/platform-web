import { useMemo, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { radarData } from "./fixtures";
import {
  capitalFlowAdapter,
  useRadarEvidence,
  useRadarFlows,
  useRadarGraph,
  useRadarOverview,
  useRadarTheme,
  useRadarVietnam,
} from "./api";
import type { EvidenceState, RadarData } from "./types";

function Meta({
  state,
  quality,
  claimId,
}: {
  state: EvidenceState;
  quality: string;
  claimId: string;
}) {
  return (
    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
      <Chip size="small" label={state} variant="outlined" />
      <Chip size="small" label={`Evidence: ${quality}`} variant="outlined" />
      <Button component={Link} to={`/evidence/${claimId}`} size="small">
        Evidence
      </Button>
    </Stack>
  );
}
function Filters() {
  const [params, setParams] = useSearchParams();
  const set = (key: string, value: string) => {
    if (value) params.set(key, value);
    else params.delete(key);
    setParams(params);
  };
  return (
    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mb: 3 }}>
      <FormControl size="small" sx={{ minWidth: 150 }}>
        <InputLabel id="capital-flow-geography-label">Geography</InputLabel>
        <Select
          labelId="capital-flow-geography-label"
          label="Geography"
          value={params.get("geography") ?? ""}
          onChange={(e) => set("geography", e.target.value)}
        >
          <MenuItem value="">All</MenuItem>
          <MenuItem value="Global">Global</MenuItem>
          <MenuItem value="Vietnam">Vietnam</MenuItem>
        </Select>
      </FormControl>
      <FormControl size="small" sx={{ minWidth: 140 }}>
        <InputLabel id="capital-flow-flow-type-label">Flow type</InputLabel>
        <Select
          labelId="capital-flow-flow-type-label"
          label="Flow type"
          value={params.get("flowType") ?? ""}
          onChange={(e) => set("flowType", e.target.value)}
        >
          <MenuItem value="">All</MenuItem>
          <MenuItem value="FDI">FDI</MenuItem>
          <MenuItem value="Trade">Trade</MenuItem>
          <MenuItem value="Capex">Capex</MenuItem>
        </Select>
      </FormControl>
      <Button variant="outlined" onClick={() => setParams({})}>
        Reset filters
      </Button>
    </Stack>
  );
}
function Header({ title, subtitle }: { title: string; subtitle: string }) {
  const [params] = useSearchParams();
  const state = params.get("state");
  const stateMessage: Record<
    string,
    { severity: "info" | "warning" | "error"; text: string }
  > = {
    empty: {
      severity: "info",
      text: "No observations are available for this view.",
    },
    "filtered-empty": {
      severity: "info",
      text: "The selected filters removed all observations. Reset filters to continue.",
    },
    partial: {
      severity: "warning",
      text: "Partial dataset: one or more source series are unavailable.",
    },
    stale: {
      severity: "warning",
      text: "Stale dataset: the latest retrieval is outside the freshness window.",
    },
    error: {
      severity: "error",
      text: "This section could not be loaded. Retry the request or return to Overview.",
    },
    unauthorized: {
      severity: "error",
      text: "You are not authorized to view this dataset.",
    },
    timeout: {
      severity: "error",
      text: "The request timed out. Completed observations remain available.",
    },
  };
  return (
    <Box sx={{ mb: 3 }}>
      <Typography variant="overline" color="primary">
        CAPITAL FLOW RADAR · AS OF {radarData.asOf}
      </Typography>
      <Typography variant="h1">{title}</Typography>
      <Typography color="text.secondary">{subtitle}</Typography>
      <Alert severity="info" sx={{ mt: 2 }}>
        Evidence-backed observations show source, period, unit, freshness, and
        evidence state. Values are not investment recommendations.
      </Alert>
      {state && stateMessage[state] && (
        <Alert
          severity={stateMessage[state].severity}
          sx={{ mt: 1 }}
          role="status"
        >
          {stateMessage[state].text}
        </Alert>
      )}
    </Box>
  );
}
function Cards({ data = radarData }: { data?: RadarData }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "1fr",
          sm: "repeat(2,1fr)",
          lg: "repeat(4,1fr)",
        },
        gap: 2,
      }}
    >
      {data.insights.map((i) => (
        <Card key={i.id}>
          <CardContent>
            <Typography color="text.secondary" variant="body2">
              {i.title}
            </Typography>
            <Typography variant="h4" sx={{ my: 1 }}>
              {i.value == null ? "—" : `${i.value} ${i.unit}`}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {i.comparison}
            </Typography>
            <Typography
              variant="caption"
              color="text.secondary"
              display="block"
              sx={{ mt: 1 }}
            >
              Period: Apr–Aug 2026 · As of: {data.asOf}
            </Typography>
            <Typography
              variant="caption"
            color="text.primary"
              display="block"
            >
              Freshness: {i.stale ? "STALE" : "CURRENT"} · Retrieved: Sep 1,
              2026
            </Typography>
            <Meta
              state={i.evidenceState}
              quality={i.evidenceQuality}
              claimId={i.claimId}
            />
            {i.stale && (
              <Typography variant="caption" color="text.primary">
                Stale: refresh required
              </Typography>
            )}
          </CardContent>
        </Card>
      ))}
    </Box>
  );
}
function FlowTable({
  rows = radarData.flows,
}: {
  rows?: typeof radarData.flows;
}) {
  return (
    <Card>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Purpose of funds</TableCell>
            <TableCell>Direction</TableCell>
            <TableCell>Geography</TableCell>
            <TableCell>Type</TableCell>
            <TableCell align="right">Value</TableCell>
            <TableCell>Evidence</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell>
                <Typography fontWeight={600}>{r.purpose ?? r.label}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {r.label} · {r.sector}
                </Typography>
              </TableCell>
              <TableCell>{r.direction ?? "NOT CLASSIFIED"}<br /><Typography variant="caption" color="text.secondary">{r.trend ?? "Trend unavailable"}</Typography></TableCell>
              <TableCell>{r.flowType}</TableCell>
              <TableCell align="right">
                {r.value} {r.unit}
                <br />
                <Typography
                  variant="caption"
                  color="text.primary"
                >
                  {r.change > 0 ? "+" : ""}
                  {r.change}%
                </Typography>
              </TableCell>
              <TableCell>
                <Meta
                  state={r.evidenceState}
                  quality={r.evidenceQuality}
                  claimId={r.claimId}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
export function OverviewPage() {
  const [params] = useSearchParams();
  const state = (params.get("state") ??
    "success") as import("./api").FixtureState;
  const noData = state === "empty" || state === "filtered-empty";
  const query = useRadarOverview(state);
  const data = query.data;
  return (
    <>
      <Header
        title="Overview"
        subtitle="A provenance-first view of tracked capital signals across global markets and Vietnam."
      />
      <Filters />
      {query.isLoading ? (
        <Alert severity="info" role="status">
          Loading overview…
        </Alert>
      ) : query.isError ? (
        <Alert severity="error">
          Unable to load overview. Request ID unavailable; retry the view.
        </Alert>
      ) : noData || (data && data.flows.length === 0) ? (
        <Card>
          <CardContent>
            <Typography variant="h6">No data for this view</Typography>
            <Typography color="text.secondary">
              Choose a broader period or reset the filters.
            </Typography>
          </CardContent>
        </Card>
      ) : (
        data && (
          <>
            <Cards data={data} />
            <Box sx={{ mt: 3 }}>
              <Typography variant="h5" sx={{ mb: 1 }}>
                Tracked flow trend
              </Typography>
              <Card>
                <CardContent>
                  <Typography color="text.secondary">
                    USD bn · monthly observation period
                  </Typography>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "end",
                      gap: 1,
                      height: 160,
                      mt: 2,
                    }}
                  >
                    {data.series.map((p) => (
                      <Box key={p.period} sx={{ flex: 1, textAlign: "center" }}>
                        <Box
                          sx={{
                            height: `${p.value}px`,
                            maxHeight: 120,
                            bgcolor: "primary.main",
                            borderRadius: 1,
                          }}
                        />
                        <Typography variant="caption">
                          {p.period.slice(5)}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                </CardContent>
              </Card>
            </Box>
          </>
        )
      )}
    </>
  );
}
export function FlowsPage() {
  const [params] = useSearchParams();
  const queryParams = {
    geography: params.get("geography") || undefined,
    flowType: params.get("flowType") || undefined,
  };
  const query = useRadarFlows(queryParams);
  const rows = useMemo(() => query.data?.flows ?? [], [query.data]);
  return (
    <>
      <Header
        title="Capital Flow"
        subtitle="Sortable flow rankings with shared period, unit, and evidence context."
      />
      <Filters />
      {query.isLoading ? (
        <Alert severity="info" role="status">
          Loading flows…
        </Alert>
      ) : query.isError ? (
        <Alert severity="error">Unable to load flows. Retry the request.</Alert>
      ) : rows.length === 0 ? (
        <Alert severity="info" role="status">No observations are available for the selected database filters.</Alert>
      ) : (
        <>
          {query.data?.isPartial && <Alert severity="warning" role="status">Partial dataset: some authoritative observations are unavailable.</Alert>}
          <FlowTable rows={rows} />
        </>
      )}
    </>
  );
}
export function VietnamPage() {
  const query = useRadarVietnam();
  return (
    <>
      <Header
        title="Vietnam"
        subtitle="Vietnam macro, trade, FDI, and sector signals kept distinct from global observations."
      />
      {query.isError ? (
        <Alert severity="error">Unable to load Vietnam observations.</Alert>
      ) : (
        query.data && (
          <>
            <Cards data={query.data} />
            <Box sx={{ mt: 3 }}>
              <Typography variant="h5" sx={{ mb: 1 }}>
                Vietnam observations
              </Typography>
              <FlowTable rows={query.data.flows} />
            </Box>
          </>
        )
      )}
    </>
  );
}
export function ThemePage() {
  const { slug = "" } = useParams();
  const known = slug === "semiconductors" || slug === "renewable-energy";
  const query = useRadarTheme(slug);
  if (!known)
    return (
      <>
        <Header
          title="Theme not found"
          subtitle="This theme is not in the approved registry."
        />
        <Button component={Link} to="/overview">
          Return to overview
        </Button>
      </>
    );
  return (
    <>
      <Header
        title={
          slug === "semiconductors" ? "Semiconductors" : "Renewable energy"
        }
        subtitle="Approved theme registry entry with related flows and evidence."
      />
      {query.isError ? (
        <Alert severity="error">Unable to load theme.</Alert>
      ) : (
        query.data && (
          <>
            <Cards data={query.data} />
            <FlowTable rows={query.data.flows} />
          </>
        )
      )}
    </>
  );
}
export function GraphPage() {
  const query = useRadarGraph();
  const data = query.data;
  const relationships = data?.relationships ?? [];
  const nodes = data?.nodes ?? [];
  return (
    <>
      <Header
        title="Flow Graph"
        subtitle="Bounded relationships with an equivalent keyboard-accessible table."
      />
      <Filters />
      {query.isError ? (
        <Alert severity="error">Unable to load graph relationships.</Alert>
      ) : (
        data && (
          <Card>
            <CardContent>
              <Typography variant="h6">Relationship map</Typography>
              <Typography color="text.secondary" sx={{ my: 2 }}>
                Evidence-bounded view · {relationships.length} relationship(s)
              </Typography>
              <Box
                component="svg"
                viewBox="0 0 800 220"
              role="group"
                aria-label="Capital flow relationship graph"
                sx={{
                  width: "100%",
                  minHeight: 180,
                  border: 1,
                  borderColor: "divider",
                  borderRadius: 1,
                }}
              >
                {relationships.map((r, index) => {
                  const y = 70 + index * 60;
                  const source =
                    nodes.find((n) => n.id === r.sourceId)?.label ?? r.sourceId;
                  const target =
                    nodes.find((n) => n.id === r.targetId)?.label ?? r.targetId;
                  return (
                    <g
                      key={r.id}
                      tabIndex={0}
                      role="button"
                      aria-label={`${source} to ${target}, ${r.value} ${r.unit}`}
                    >
                      <line
                        x1="220"
                        y1={y}
                        x2="580"
                        y2={y}
                        stroke="currentColor"
                        strokeWidth="3"
                        markerEnd="url(#arrow)"
                      />
                      <text x="40" y={y + 5} fill="currentColor">
                        {source}
                      </text>
                      <text x="600" y={y + 5} fill="currentColor">
                        {target}
                      </text>
                      <text x="350" y={y - 10} fill="currentColor">
                        {r.label}: {r.value} {r.unit}
                      </text>
                    </g>
                  );
                })}
                <defs>
                  <marker
                    id="arrow"
                    markerWidth="8"
                    markerHeight="8"
                    refX="7"
                    refY="3"
                    orient="auto"
                  >
                    <path d="M0,0 L0,6 L7,3 z" fill="currentColor" />
                  </marker>
                </defs>
              </Box>
              <Typography variant="h6" sx={{ mt: 3 }}>
                Semantic relationship table
              </Typography>
              <FlowTable
                rows={data.flows.slice(
                  0,
                  relationships.length || data.flows.length,
                )}
              />
            </CardContent>
          </Card>
        )
      )}
    </>
  );
}
export function EvidencePage() {
  const { claimId = "" } = useParams();
  const query = useRadarEvidence(claimId);
  if (query.isError)
    return (
      <>
        <Header
          title="Evidence not found"
          subtitle="No evidence record exists for this claim ID."
        />
        <Button component={Link} to="/overview">
          Return to overview
        </Button>
      </>
    );
  const detail = query.data;
  return (
    <>
      <Header title="Evidence" subtitle={claimId} />
      {detail && (
        <Card>
          <CardContent>
            <Typography variant="h6">Claim record</Typography>
            <Typography sx={{ mt: 2 }}>{detail.claimText}</Typography>
            <Typography sx={{ mt: 2 }}>
              Observation period: {detail.observationPeriod} · Method:{" "}
              {detail.method} · Version: {detail.methodVersion}
            </Typography>
            <Typography variant="h6" sx={{ mt: 2 }}>
              Supporting evidence
            </Typography>
            {detail.supporting.map((r) => (
              <Box key={r.sourceDocumentId} sx={{ mt: 1 }}>
                <Button href={r.url} target="_blank" rel="noreferrer">
                  {r.title}
                </Button>
                <Typography variant="body2">
                  Source tier {r.sourceTier} · Retrieved {r.retrievedAt}
                </Typography>
              </Box>
            ))}
            <Typography variant="h6" sx={{ mt: 2 }}>
              Conflicting evidence
            </Typography>
            <Typography color="text.secondary">
              {detail.conflicting.length
                ? detail.conflicting.map((r) => r.title).join(", ")
                : "None recorded"}
            </Typography>
            <Typography variant="h6" sx={{ mt: 2 }}>
              Calculation inputs and limitations
            </Typography>
            <Typography>{detail.calculationInputs.join(" · ")}</Typography>
            <Typography color="text.secondary">
              {detail.limitations.join(" · ")}
            </Typography>
            <Typography variant="h6" sx={{ mt: 2 }}>
              Revisions
            </Typography>
            <Typography>{detail.revisions.join(" · ")}</Typography>
          </CardContent>
        </Card>
      )}
    </>
  );
}
export function ResearchPage() {
  const [question, setQuestion] = useState("");
  const [status, setStatus] = useState<
    | "IDLE"
    | "RUNNING"
    | "COMPLETED"
    | "CANCELLED"
    | "ERROR"
    | "CONFIGURATION_REQUIRED"
  >("IDLE");
  const [runId, setRunId] = useState<string>();
  const [result, setResult] = useState<{
    claims: Array<{ id: string; text: string; citation_ids: string[] }>;
    hypotheses: string[];
  }>();
  const token = useRef(0);
  const run = () => {
    const currentToken = ++token.current;
    setStatus("RUNNING");
    window.setTimeout(() => {
      void capitalFlowAdapter
        .research(question)
        .then((data) => {
          if (currentToken !== token.current) return;
          const ids = new Set(data.citations.map((c) => c.claimId));
          const valid = data.claims.every((c) =>
            c.citation_ids.every((id) => ids.has(id)),
          );
          if (!valid) throw new Error("Citation integrity failure");
          setRunId(data.request_id);
          setResult(data);
          setStatus(
            data.status === "CONFIGURATION_REQUIRED"
              ? "CONFIGURATION_REQUIRED"
              : data.status === "COMPLETED"
                ? "COMPLETED"
                : "ERROR",
          );
        })
        .catch(() => {
          if (currentToken === token.current) setStatus("ERROR");
        });
    }, 200);
  };
  const cancel = () => {
    token.current += 1;
    if (runId)
      void capitalFlowAdapter.cancelResearch(runId).catch(() => undefined);
    setStatus("CANCELLED");
  };
  return (
    <>
      <Header
        title="AI Research"
        subtitle="Read-only research organization with citation integrity and explicit hypotheses."
      />
      <Card>
        <CardContent>
          <TextField
            fullWidth
            label="Research question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g. What changed in Vietnam flows?"
          />
          <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
            <Button
              variant="contained"
              disabled={!question.trim() || status === "RUNNING"}
              onClick={run}
            >
              Run research
            </Button>
            <Button disabled={status !== "RUNNING"} onClick={cancel}>
              Cancel
            </Button>
            <Button
              disabled={!question.trim() || status === "RUNNING"}
              onClick={run}
            >
              Retry
            </Button>
          </Stack>
          {status === "RUNNING" && (
            <Alert severity="info" role="status" sx={{ mt: 3 }}>
              Research running…
            </Alert>
          )}
          {status === "CANCELLED" && (
            <Alert severity="warning" role="status" sx={{ mt: 3 }}>
              Research cancelled.
            </Alert>
          )}
          {status === "ERROR" && (
            <Alert severity="error" role="status" sx={{ mt: 3 }}>
              Research failed or returned incomplete citations.
            </Alert>
          )}
          {status === "CONFIGURATION_REQUIRED" && (
            <Alert severity="warning" role="status" sx={{ mt: 3 }}>
              Research provider configuration is required.
            </Alert>
          )}
          {status === "COMPLETED" && result && (
            <Box sx={{ mt: 3 }}>
              <Alert severity="success" role="status">
                Completed · citations validated
              </Alert>
              {result.claims.map((claim) => (
                <Box key={claim.id}>
                  <Typography sx={{ mt: 2 }}>{claim.text}</Typography>
                  <Button component={Link} to={`/evidence/${claim.id}`}>
                    View citation
                  </Button>
                </Box>
              ))}
              <Typography variant="h6" sx={{ mt: 2 }}>
                Remaining hypothesis
              </Typography>
              <Typography color="text.secondary">
                {result.hypotheses.join(" ")}
              </Typography>
            </Box>
          )}
        </CardContent>
      </Card>
    </>
  );
}
