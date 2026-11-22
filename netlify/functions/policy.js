// Netlify Serverless Function: Secure bridge between StudyShield Admin Console and NextDNS API
// Required Netlify Environment Variables:
//   NEXTDNS_PROFILE_ID  (your 6-character NextDNS Profile ID)
//   NEXTDNS_API_KEY     (generated under my.nextdns.io -> Account -> API)

export async function handler(event) {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: "Method not allowed" }),
    };
  }

  const PROFILE_ID = process.env.NEXTDNS_PROFILE_ID;
  const API_KEY = process.env.NEXTDNS_API_KEY;

  if (!PROFILE_ID || !API_KEY) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        ok: false,
        error: "Missing NEXTDNS_PROFILE_ID or NEXTDNS_API_KEY in Netlify Environment Variables.",
      }),
    };
  }

  try {
    const payload = JSON.parse(event.body || "{}");
    const { action, domains } = payload;
    const domainList = Array.isArray(domains) ? domains : [domains].filter(Boolean);

    if (!domainList.length) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ ok: false, error: "No domain provided." }),
      };
    }

    const cleanDomains = domainList.map((d) =>
      d.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0].trim()
    );

    const results = [];

    for (const domain of cleanDomains) {
      if (action === "allow") {
        await fetch(
          `https://api.nextdns.io/profiles/${PROFILE_ID}/denylist/${encodeURIComponent(domain)}`,
          {
            method: "DELETE",
            headers: { "X-Api-Key": API_KEY },
          }
        );

        const res = await fetch(
          `https://api.nextdns.io/profiles/${PROFILE_ID}/allowlist`,
          {
            method: "POST",
            headers: {
              "X-Api-Key": API_KEY,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ id: domain, active: true }),
          }
        );
        results.push({ domain, action: "allow", status: res.status });
      } else if (action === "block") {
        await fetch(
          `https://api.nextdns.io/profiles/${PROFILE_ID}/allowlist/${encodeURIComponent(domain)}`,
          {
            method: "DELETE",
            headers: { "X-Api-Key": API_KEY },
          }
        );

        const res = await fetch(
          `https://api.nextdns.io/profiles/${PROFILE_ID}/denylist`,
          {
            method: "POST",
            headers: {
              "X-Api-Key": API_KEY,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ id: domain, active: true }),
          }
        );
        results.push({ domain, action: "block", status: res.status });
      }
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        ok: true,
        profile: PROFILE_ID,
        results,
        timestamp: new Date().toISOString(),
      }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ ok: false, error: err.message }),
    };
  }
}
