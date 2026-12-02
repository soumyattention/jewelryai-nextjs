import type { SummaryRow } from '@/lib/ringbuilder/summary';

/**
 * The lead email. This is the product for most jewelers — many will never open
 * the dashboard — so it has to stand on its own: the render, the spec, and one
 * button that starts a WhatsApp conversation with the customer.
 *
 * Built as an HTML string rather than a React component on purpose. Email
 * clients need tables and inline styles, none of the React ends up on a page,
 * and Next's App Router refuses to bundle `react-dom/server` at all. Every
 * interpolation goes through `esc`, because all of this is customer input.
 */

export interface NewLeadEmailProps {
  businessName: string;
  customerName: string;
  customerEmail: string;
  customerWhatsapp: string;
  summaryRows: SummaryRow[];
  customAnswers: { label: string; value: string }[];
  imageUrl: string | null;
  shareUrl: string | null;
  dashboardUrl: string;
  whatsappUrl: string;
  appName: string;
}

const CHARCOAL = '#1A1A1C';
const IVORY = '#F7F4EE';
const GOLD = '#B99860';
const TAUPE = '#8C8578';
const LINE = '#E5E0D6';

/** HTML-escapes a value. Everything interpolated below is untrusted. */
function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Only http(s) survives, so a crafted value cannot become javascript: */
function safeUrl(value: string): string {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' || url.protocol === 'mailto:'
      ? esc(url.toString())
      : '#';
  } catch {
    return '#';
  }
}

export function renderNewLeadEmail(props: NewLeadEmailProps): { html: string; text: string } {
  const specRows = props.summaryRows
    .map(
      (row) => `
        <tr>
          <td style="padding:7px 0;border-bottom:1px solid ${LINE};font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:${TAUPE};width:96px;">${esc(
            row.label
          )}</td>
          <td style="padding:7px 0;border-bottom:1px solid ${LINE};font-size:14px;color:${CHARCOAL};">${esc(
            row.value
          )}</td>
        </tr>`
    )
    .join('');

  const answerBlock = props.customAnswers.length
    ? `<tr><td style="padding:18px 24px 0;">${props.customAnswers
        .map(
          (answer) =>
            `<p style="margin:0 0 6px;font-size:14px;color:${CHARCOAL};"><span style="color:${TAUPE};">${esc(
              answer.label
            )}: </span>${esc(answer.value)}</p>`
        )
        .join('')}</td></tr>`
    : '';

  const imageBlock = props.imageUrl
    ? `<tr><td style="padding:16px 24px 0;">
         <img src="${safeUrl(props.imageUrl)}" alt="The customer's ring design" width="512"
              style="display:block;width:100%;max-width:512px;border:1px solid ${LINE};" />
       </td></tr>`
    : '';

  const shareLine = props.shareUrl
    ? ` <a href="${safeUrl(props.shareUrl)}" style="color:${TAUPE};">View the design online</a>.`
    : '';

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:0;background-color:${IVORY};">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${IVORY};padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
                 style="max-width:560px;background-color:#FFFFFF;border:1px solid ${LINE};font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
            <tr>
              <td style="background-color:${CHARCOAL};padding:16px 24px;">
                <span style="color:${IVORY};font-size:13px;letter-spacing:0.14em;text-transform:uppercase;">New ring design</span>
              </td>
            </tr>

            <tr>
              <td style="padding:24px 24px 8px;">
                <p style="margin:0;font-size:20px;color:${CHARCOAL};font-weight:600;">${esc(
                  props.customerName
                )} designed a ring</p>
                <p style="margin:6px 0 0;font-size:14px;color:${TAUPE};">Through your ${esc(
                  props.businessName
                )} design link.</p>
              </td>
            </tr>

            ${imageBlock}

            <tr>
              <td style="padding:20px 24px 0;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${specRows}</table>
              </td>
            </tr>

            ${answerBlock}

            <tr>
              <td style="padding:20px 24px 0;">
                <p style="margin:0;font-size:14px;color:${CHARCOAL};">
                  ${esc(props.customerName)}<br />
                  ${
                    props.customerEmail
                      ? `<a href="mailto:${esc(props.customerEmail)}" style="color:${GOLD};">${esc(
                          props.customerEmail
                        )}</a><br />`
                      : ''
                  }
                  ${esc(props.customerWhatsapp)}
                </p>
              </td>
            </tr>

            <tr>
              <td style="padding:24px;">
                <a href="${safeUrl(props.whatsappUrl)}"
                   style="display:block;background-color:${GOLD};color:#FFFFFF;text-decoration:none;text-align:center;padding:15px 24px;font-size:15px;font-weight:600;">
                  Message on WhatsApp
                </a>
                <a href="${safeUrl(props.dashboardUrl)}"
                   style="display:block;margin-top:10px;border:1px solid ${LINE};color:${CHARCOAL};text-decoration:none;text-align:center;padding:13px 24px;font-size:14px;">
                  Open in dashboard
                </a>
              </td>
            </tr>

            <tr>
              <td style="padding:0 24px 24px;">
                <p style="margin:0;font-size:11px;color:${TAUPE};line-height:1.6;">
                  Reply to this email and it goes straight to ${esc(props.customerName)}.${shareLine}<br />
                  AI concept visualization from ${esc(props.appName)}.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `${props.customerName} designed a ring through your ${props.businessName} link.`,
    '',
    ...props.summaryRows.map((row) => `${row.label}: ${row.value}`),
    ...props.customAnswers.map((answer) => `${answer.label}: ${answer.value}`),
    '',
    props.customerEmail ? `Email: ${props.customerEmail}` : '',
    `WhatsApp: ${props.customerWhatsapp}`,
    '',
    `Message on WhatsApp: ${props.whatsappUrl}`,
    `Open in dashboard: ${props.dashboardUrl}`,
    props.shareUrl ? `The design: ${props.shareUrl}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return { html, text };
}
