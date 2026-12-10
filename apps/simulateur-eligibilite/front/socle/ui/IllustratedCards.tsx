import { type ReactNode, useState } from "react";
import "./illustrated-cards.css";

export type IllustratedCard = {
  title: string;
  text: ReactNode;
  image?: string;
  selected?: boolean;
};

type Props = {
  cards: readonly IllustratedCard[];
  titleLevel?: 3 | 4;
  selectedLabel?: string;
};

export function IllustratedCards({
  cards,
  titleLevel = 3,
  selectedLabel,
}: Props) {
  if (cards.length === 0) return null;
  return (
    <ul className="socle-illustrated-cards">
      {cards.map((card) => (
        <Card
          card={card}
          key={card.title}
          selectedLabel={selectedLabel}
          titleLevel={titleLevel}
        />
      ))}
    </ul>
  );
}

type CardProps = Required<Pick<Props, "titleLevel">> &
  Pick<Props, "selectedLabel"> & { card: IllustratedCard };

function Card({ card, titleLevel, selectedLabel }: CardProps) {
  const Title = titleLevel === 3 ? "h3" : "h4";
  return (
    <li
      aria-current={card.selected ? "true" : undefined}
      className={
        card.selected ? "socle-illustrated-cards--selected" : undefined
      }
    >
      <div className="socle-illustrated-cards__media">
        {card.selected && selectedLabel && (
          <p className="fr-badge fr-badge--success">{selectedLabel}</p>
        )}
        <Illustration key={card.image} src={card.image} />
      </div>
      <div className="socle-illustrated-cards__body">
        <Title className="socle-illustrated-cards__title">{card.title}</Title>
        <p>{card.text}</p>
      </div>
    </li>
  );
}

type Status = "loading" | "loaded" | "failed";

function Illustration({ src }: { src?: string }) {
  const [status, setStatus] = useState<Status>("loading");
  if (!src || status === "failed") return null;
  return (
    <>
      <img
        alt=""
        hidden={status === "loading"}
        src={src}
        onLoad={() => setStatus("loaded")}
        onError={() => setStatus("failed")}
      />
      {status === "loading" && (
        <p className="socle-illustrated-cards__loading" role="status">
          En cours de chargement
        </p>
      )}
    </>
  );
}
