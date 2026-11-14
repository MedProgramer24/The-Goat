import type { Token } from "./tokens";

export function Swatch({ token, detail }: { token: Token; detail: string }) {
  return (
    <figure className="sl-swatch" style={{ margin: 0 }}>
      <div className="sl-swatch-chip" style={{ background: token.hex }} aria-hidden="true" />
      <figcaption className="sl-swatch-meta">
        <strong>{token.name}</strong>
        {token.hex}
        <br />
        {detail}
      </figcaption>
    </figure>
  );
}
