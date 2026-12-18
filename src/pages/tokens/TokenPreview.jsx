import "./TokenPreview.css";

export const tokenFonts = {
  sans: ["Sans serif", "system-ui, Arial, sans-serif"],
  serif: ["Serif", "Georgia, serif"],
  mono: ["Monospace", "'Courier New', monospace"],
};

export const tokenViewerBase = (process.env.REACT_APP_VIEWER_URL || "https://screen.bigburry.com").replace(/\/+$/, "");

export default function TokenPreview({ template, number }) {
  const text = String(number);
  const size = Math.min(template.size, template.caption ? 72 : 90, 94 / Math.max(1, text.length * 0.64));
  return (
    <div aria-label={`Token preview ${number}`} className="token-preview"
      style={{
        backgroundColor: template.background,
        backgroundImage: template.background_image_url ? `url(${JSON.stringify(template.background_image_url)})` : undefined,
        backgroundSize: template.background_fit || "cover",
        color: template.foreground,
        fontFamily: (tokenFonts[template.font] || tokenFonts.sans)[1],
        "--token-preview-weight": template.weight,
      }}>
      {template.caption && <span className="token-preview-caption">{template.caption}</span>}
      <span className="token-preview-number" style={{ fontSize: `${size * 0.5625}cqw` }}>{text}</span>
    </div>
  );
}
