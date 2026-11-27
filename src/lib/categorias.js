export const DAILY_CATEGORY_ID = `cat-dia-a-dia`;

export const GROUP_LABELS = {
  essential: `Essenciais`,
  "non-essential": `Não essenciais`,
  investment: `Investimento`,
  debt: `Dívidas`,
  daily: `Dia a dia`,
};

export const GROUP_ORDER = [
  `essential`,
  `non-essential`,
  `investment`,
  `debt`,
  `daily`,
];

export const DEFAULT_CATEGORIES = [
  {
    id: `cat-home`,
    name: `Moradia`,
    icon: `home`,
    group: `essential`,
  },
  {
    id: `cat-shopping-cart`,
    name: `Alimentação`,
    icon: `shopping-cart`,
    group: `essential`,
  },
  {
    id: `cat-heart-pulse`,
    name: `Saúde`,
    icon: `heart-pulse`,
    group: `essential`,
  },
  {
    id: `cat-car`,
    name: `Transporte`,
    icon: `car`,
    group: `essential`,
  },
  {
    id: `cat-plug`,
    name: `Serviços básicos`,
    icon: `plug`,
    group: `essential`,
  },
  {
    id: `cat-shirt`,
    name: `Vestimenta/acessórios`,
    icon: `shirt`,
    group: `non-essential`,
  },
  {
    id: `cat-refrigerator`,
    name: `Eletrodomésticos`,
    icon: `refrigerator`,
    group: `non-essential`,
  },
  {
    id: `cat-repeat`,
    name: `Assinaturas`,
    icon: `repeat`,
    group: `non-essential`,
  },
  {
    id: `cat-gift`,
    name: `Oferta`,
    icon: `gift`,
    group: `investment`,
  },
  {
    id: `cat-church`,
    name: `Dízimo`,
    icon: `church`,
    group: `investment`,
  },
  {
    id: `cat-shield`,
    name: `Reserva de emergência`,
    icon: `shield`,
    group: `investment`,
  },
  {
    id: `cat-trending-up`,
    name: `Investimentos diversos`,
    icon: `trending-up`,
    group: `investment`,
  },
  {
    id: `cat-landmark`,
    name: `Dívidas`,
    icon: `landmark`,
    group: `debt`,
  },
  {
    id: DAILY_CATEGORY_ID,
    name: `Dia a dia`,
    icon: `calendar`,
    group: `daily`,
  },
  {
    id: `cat-cartao`,
    name: `Cartão de crédito`,
    icon: `credit-card`,
    group: `non-essential`,
  },
];

export const EXTRA_CATEGORY_ICONS = [
  `cat-graduation-cap`,
  `cat-party-popper`,
  `cat-circle`,
];

export function groupCategories(e) {
  let t = new Map(e.map((e) => [e.id, e])),
    n = [],
    r = [];
  for (let e of DEFAULT_CATEGORIES) {
    let i = t.get(e.id);
    if (i) {
      if (!i.group) {
        r.push({
          id: e.id,
          patch: {
            name: e.name,
            group: e.group,
            archived: false,
          },
        });
      }
    } else {
      n.push(e);
    }
  }
  for (let e of EXTRA_CATEGORY_ICONS) {
    let n = t.get(e);
    if (n && !n.group && !n.deletedAt) {
      r.push({
        id: e,
        patch: {
          archived: true,
          group: `non-essential`,
        },
      });
    }
  }
  return {
    create: n,
    update: r,
  };
}

export function categoryGroup(e, t) {
  return (
    e.find((e) => e.id === t)?.group ??
    DEFAULT_CATEGORIES.find((e) => e.id === t)?.group ??
    `essential`
  );
}

export const EDITABLE_GROUPS = GROUP_ORDER.filter((e) => e !== `daily`);
