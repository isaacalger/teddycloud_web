import { Progress, theme } from "antd";

import { withBase } from "../../../utils/basePath";

type Props = { saved: number; total: number; busy: boolean; picture: string; size: number };

/** A Tonie figure inside a ring that fills as its songs reach the library. */
export const ProgressRing = ({ saved, total, busy, picture, size }: Props) => {
    const { token } = theme.useToken();
    const inner = Math.round(size * 0.74);
    return (
        <Progress
            type="circle"
            size={size}
            percent={total ? Math.round((saved / total) * 100) : 0}
            strokeColor={busy ? token.colorWarning : token.colorSuccess}
            strokeWidth={size > 100 ? 5 : 7}
            format={() =>
                picture ? (
                    <img
                        src={withBase(picture)}
                        alt=""
                        style={{
                            width: inner,
                            height: inner,
                            objectFit: "contain",
                            // Deliberately white: figure art is drawn for a white background, in dark mode too.
                            background: "#fff",
                            borderRadius: "50%",
                            padding: Math.round(inner * 0.09),
                            display: "block",
                            margin: "0 auto",
                        }}
                    />
                ) : null
            }
        />
    );
};
