import { useState } from "react";
import { Button, Input, Space, theme, Typography } from "antd";
import { useTranslation } from "react-i18next";

type Props = { name: string; onAdd: (query: string) => void };

export const AddMoreSongs = ({ name, onAdd }: Props) => {
    const { t } = useTranslation();
    const { token } = theme.useToken();
    const [value, setValue] = useState("");
    const submit = () => {
        const query = value.trim();
        if (!query) return;
        onAdd(query);
        setValue("");
    };
    return (
        <div
            style={{
                marginTop: 20,
                padding: 14,
                borderRadius: token.borderRadiusLG,
                background: token.colorFillQuaternary,
            }}
        >
            <Typography.Text strong>
                {t("tonies.songDownloader.addMore.label", { name })}
            </Typography.Text>
            <Typography.Paragraph type="secondary" style={{ margin: "4px 0 10px" }}>
                {t("tonies.songDownloader.addMore.hint")}
            </Typography.Paragraph>
            <Space.Compact style={{ width: "100%" }}>
                <Input
                    maxLength={500}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    onPressEnter={submit}
                    placeholder={t("tonies.songDownloader.addMore.placeholder")}
                    aria-label={t("tonies.songDownloader.addMore.label", { name })}
                />
                <Button type="primary" onClick={submit} disabled={!value.trim()}>
                    {t("tonies.songDownloader.addMore.submit")}
                </Button>
            </Space.Compact>
        </div>
    );
};
