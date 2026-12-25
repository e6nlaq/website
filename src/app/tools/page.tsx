import { SquareArrowOutUpRightIcon as PopupIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { type ToolKeys, toolMeta } from "@/text/meta";
import type { ToolMeta } from "@/types/meta";

// toolMeta に登録済みのツールはキーだけ渡し、そうでないものはオブジェクトで渡す
type ToolEntry =
  | { key: ToolKeys }
  | { name: string; description: string; href: string; icon?: string };

const STORES: {
  title: string;
  description: string;
  items: ToolEntry[];
}[] = [
  {
    title: "Math",
    description: "数学系",
    items: [{ key: "tools/mod" }],
  },
  {
    title: "Competitive Programming",
    description: "競プロ系",
    items: [
      { key: "tools/ajl-simulator" },
      {
        name: "neoj",
        description: "新時代の競プロ向けCLI",
        href: "https://e6nlaq.github.io/neoj/",
        icon: "https://e6nlaq.github.io/neoj/favicon.svg",
      },
      {
        name: "AtCoder AWC Tab",
        description:
          "AtCoderのナビゲーションバーに、今日のAWCへのリンクを追加するUserScript",
        href: "https://greasyfork.org/ja/scripts/566748-atcoder-awc-tab",
      },
      {
        name: "AtCoder Shorter Affiliation",
        description: "AtCoderの順位表の「所属」列をスリムにするUserScript",
        href: "https://greasyfork.org/ja/scripts/575455-atcoder-shorter-affiliation",
      },
      {
        name: "AtCoder Zip Copy",
        description:
          "AtCoderの問題文中の .zip リンクの横にコピーボタンを追加するUserScript",
        href: "https://greasyfork.org/ja/scripts/575504-atcoder-zip-copy",
      },
      {
        name: "AtCoder Nickname",
        description: "AtCoderにニックネーム機能を追加するUserScript",
        href: "https://greasyfork.org/ja/scripts/599815-atcoder-nickname",
      },
    ],
  },
  {
    title: "Utility",
    description: "便利系",
    items: [
      { key: "tools/qr-reader" },
      { key: "tools/red-sheet" },
      { key: "tools/clock" },
      { key: "tools/sum-times" },
      { key: "tools/time2sec" },
      { key: "tools/kanji-gacha" },
      { key: "tools/rinu-checker" },
    ],
  },
  {
    title: "Maker",
    description: "作成系",
    items: [
      {
        name: "e6nlaq式路線図メーカー",
        description: "きれいな路線図を簡単に作成できるツール",
        href: "https://e6nlaq.github.io/trainmap-maker",
        icon: "https://e6nlaq.github.io/trainmap-maker/favicon.png",
      },
    ],
  },
  {
    title: "Classic",
    description: "旧作たち",
    items: [
      {
        name: "rinu.jp Checker",
        description: "元祖rinu.jp Checker(HTML製)",
        icon: "https://e6nlaq.github.io/rinucf-checker/img/favicon.png",
        href: "https://e6nlaq.github.io/rinucf-checker",
      },
      {
        name: "School Hit",
        description: "学校で日にちから指名される確率を計算するサイト",
        href: "https://e6nlaq.github.io/school-hits",
        icon: "https://e6nlaq.github.io/school-hits/favicon.png",
      },
      {
        name: "Aqua",
        description: "Fast, short, and easy. を謳うクセ強自作言語",
        href: "https://e6nlaq.github.io/aqua",
        icon: "https://e6nlaq.github.io/aqua/image/aqua.svg",
      },
      {
        name: "Maji Alarm",
        description: "ガチのマジで絶対起こすアラーム",
        href: "https://maji-alarm.vercel.app/",
        icon: "https://maji-alarm.vercel.app/favicon.svg",
      },
      {
        name: "e6nlaq.github.io",
        description: "旧サイト on GitHub Pages",
        href: "https://e6nlaq.github.io",
        icon: "https://e6nlaq.github.io/image/icon.png",
      },
    ],
  },
];

function toToolItemProps(entry: ToolEntry): {
  id: string;
  name: string;
  description: string;
  icon?: string;
  href: string;
} {
  if ("key" in entry) {
    const meta = toolMeta[entry.key] as ToolMeta;
    return {
      id: entry.key,
      name: meta.title,
      description: meta.description,
      icon: meta.logo,
      href: `/${entry.key}`,
    };
  }
  return { id: entry.href, ...entry };
}

function Store({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <Card className="w-full md:py-16 md:px-8">
      <CardHeader>
        <CardTitle>
          <div className="flex items-center gap-x-4">
            <h2 className="text-3xl font-black">{title}</h2>
            <p className="text-xs font-normal">{description}</p>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-y-4">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {children}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ToolItem({
  name,
  description,
  icon,
  href,
}: {
  name: string;
  description: string;
  icon?: string;
  href: string;
}) {
  const outerLink = href.startsWith("http");
  const LinkComponent = outerLink ? "a" : Link;

  return (
    <Item
      variant="outline"
      render={
        <LinkComponent
          href={href}
          target={outerLink ? "_blank" : undefined}
          rel={outerLink ? "noopener noreferrer" : undefined}
        >
          {icon !== undefined && (
            <ItemMedia variant="image">
              <Image
                src={icon}
                alt={name}
                width={128}
                height={128}
                className="object-cover"
              />
            </ItemMedia>
          )}
          <ItemContent>
            <ItemTitle>
              {name}{" "}
              {outerLink && (
                <PopupIcon className="inline size-3" aria-hidden="true" />
              )}
            </ItemTitle>
            <ItemDescription className="text-pretty">
              {description}
            </ItemDescription>
          </ItemContent>
        </LinkComponent>
      }
    ></Item>
  );
}

export default function Tools() {
  return (
    <div className="flex flex-col items-start w-full gap-y-8">
      <h1 className="sr-only">ツール一覧</h1>
      {STORES.map((store) => (
        <Store
          key={store.title}
          title={store.title}
          description={store.description}
        >
          {store.items.map((entry) => {
            const props = toToolItemProps(entry);
            return <ToolItem key={props.id} {...props} />;
          })}
        </Store>
      ))}
    </div>
  );
}
