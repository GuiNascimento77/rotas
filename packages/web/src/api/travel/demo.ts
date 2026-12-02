import { demoDestinations, destinationList, resolveDemoCity } from "./destinations";
import { assemble, maps, type Trip } from "./model";

const guides = [
  {
    city: "Lisboa",
    areas: ["Arroios", "Baixa", "Príncipe Real"],
    rates: [
      [240, 420],
      [460, 680],
      [720, 1050],
    ] as [number, number][],
    places: [
      ["Praça do Comércio", "Comece pela praça à beira do Tejo e caminhe pela Baixa."],
      ["Miradouro de Santa Luzia", "Um mirante sobre os telhados de Alfama."],
      [
        "Mosteiro dos Jerónimos",
        "Arquitetura manuelina no bairro de Belém. Confira ingressos e horários.",
      ],
      ["Torre de Belém", "Veja a fortificação do lado de fora e caminhe pela orla."],
    ],
  },
  {
    city: "Rio de Janeiro",
    areas: ["Catete", "Copacabana", "Ipanema"],
    rates: [
      [180, 340],
      [370, 610],
      [640, 980],
    ] as [number, number][],
    places: [
      ["Praia de Ipanema", "Caminhe pela orla e siga até o Arpoador."],
      [
        "Jardim Botânico do Rio de Janeiro",
        "Reserve tempo para caminhar pelas alamedas. Confira ingressos.",
      ],
      ["Museu do Amanhã", "Combine a visita com um passeio pela Praça Mauá."],
      ["Escadaria Selarón", "Conheça os mosaicos entre a Lapa e Santa Teresa."],
    ],
  },
  {
    city: "Buenos Aires",
    areas: ["San Telmo", "Recoleta", "Palermo"],
    rates: [
      [160, 320],
      [360, 550],
      [580, 900],
    ] as [number, number][],
    places: [
      ["Mercado de San Telmo", "Explore o mercado coberto e as ruas do bairro."],
      ["Plaza de Mayo", "Caminhe pela praça e veja a Casa Rosada por fora."],
      ["El Ateneo Grand Splendid", "Visite a livraria instalada em um antigo teatro."],
      ["Jardín Japonés", "Combine o jardim com um passeio pelos parques de Palermo."],
    ],
  },
];

export function demo(trip: Trip, notice?: string) {
  const city = resolveDemoCity(trip.destination);
  const guide = guides.find((guide) => guide.city === city);
  return assemble(trip, {
    mode: "demo",
    stays:
      guide?.areas.map((name, i) => ({
        name: `Hospedagem em ${name}`,
        range: guide.rates[i],
        description: ["Faixa econômica", "Faixa intermediária", "Faixa de conforto"][i],
        url: maps(`Hospedagens em ${name}, ${guide.city}`),
      })) ?? [],
    places:
      guide?.places.map(([name, description]) => ({
        name,
        description,
        url: maps(`${name}, ${guide.city}`),
      })) ?? [],
    notices: [
      notice,
      guide
        ? "As faixas são fictícias, por noite, e não refletem suas datas nem o número de viajantes. Não são cotações."
        : `Este destino não faz parte da demonstração. Experimente ${destinationList(demoDestinations())}, ou desative o modo demonstração.`,
    ].filter((value): value is string => !!value),
  });
}
