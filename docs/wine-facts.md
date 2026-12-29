# How to read the wine guide

The [catalog](../public/data/wines.json) covers 38 grape entries, 12 named wines, four blends and one global style. A grape's historic home can differ from the place that made it famous. Malbec, for example, comes from France. The guide's full-bodied example comes from Mendoza, Argentina.

Each name has one quiz category so that the same example works across all six modes. These categories overlap in real life. A Riesling can be aromatic, light in body and sweet all at once. The tasting notes describe possibilities. Vintage, ripeness and winemaking all affect the result.

## What the quiz tests

The [answer key](quiz-answer-key.tsv) lists all 55 entries alphabetically. Use the **Quiz style** column for Category Match, Wine Selection, Quick Fire and style reviews. In Odd One Out, three entries share a style and one differs. Description Match uses the nine style descriptions. Read the **Origin Match question** alongside its country answer to see which place the quiz asks about.

- For a grape, Origin Match normally asks for the country of origin. For a wine or blend, it asks about the place behind the name or tradition.
- When the history is disputed, spans borders or refers to a worldwide style, the question names a specific region. The answer is the country containing that region. For example, Provence is in France, and winemakers produce rosé all over the world.
- The light red example is classic Valpolicella. Ripasso and Amarone can have much more body. The Zinfandel example is a ripe California red. The guide also distinguishes red Bordeaux blends from white ones.
- Sweetness and fortification are separate questions. Dry Fino Sherry, sweet fortified Port and naturally sweet Sauternes all fit **Sweet or Fortified Wine** for different reasons.

## Sources and scope

- The [Vitis International Variety Catalogue](https://www.vivc.de/) records grape names, origins and parentage. The numbers below refer to its [passport data snapshot](https://github.com/brandon-roy/grapevine-pedigree-explorer/blob/7f5c6a056c34fc9a2fdbbdd0903277d40f1c8d6a/vivc_passport_table.csv). The country field can be broad, blank or disputed.
- The [EU list of protected wine names, Appendix 1](https://github.com/lexifina/european-union-law/blob/b3feb9e27378279cd11f6b73381b6e29ef011fcf/agreement/2016/0316-01/art-016-2.md) and a [partial eAmbrosia register snapshot](https://github.com/victorsole/eAmbrosia/blob/39fb67d59d7063c58c0299254dec33ed74a588c8/eAmbrosia_API.json) establish the countries of the named appellations. The list below uses the EU file numbers. A regional example illustrates a style and can cover just part of the production area.
- The [University of Adelaide winegrape planting data for 2010](https://github.com/ElCep/adelaide_vine_maps/blob/73dd0864fdc99943ea1796ae246cb7b089b53045/data/csv/national_2010.csv) help distinguish places of cultivation from historical origins. No current acreage rankings are implied.
- Regional examples and recurring aroma, acidity and texture terms were checked against [Wine Enthusiast reviews in the Wine Reviews dataset](https://github.com/PeterChain/similar_wines/blob/d9826d96b05881825fe0ec8c5d2615e334ec09eb/datasets/winemag-data.csv). The reviews are a sample of individual bottles. The descriptions here are original summaries.

## Grape records

| Origin used in the quiz | Grape and VIVC number |
| --- | --- |
| France | Pinot Gris 9275, Sauvignon Blanc 10790, Chardonnay 2455, Sémillon 11480, Viognier 13106, Chenin Blanc 2527, Gamay 4377, Pinot Noir 9279 |
| France | Carménère 2109, Merlot 7657, Cabernet Sauvignon 1929, Malbec (Côt) 2889, Petit Verdot 12974, Petite Sirah (Durif) 3738, Syrah 11748 |
| Germany | Riesling 10077 |
| Italy | Barbera 974, Montepulciano 7949, Negroamaro 8456, Sangiovese 10680, Aglianico 121, Nebbiolo 8417, Nero d'Avola (Calabrese) 1986 |
| Portugal | Touriga Nacional 12594 |
| South Africa | Pinotage 9286 |
| Spain | Mourvèdre (Monastrell) 7915, Tempranillo 12350 |
| Argentina | Torrontés refers here to Torrontés Riojano 15162. The record identifies its parents and leaves the country blank. See Agüero et al., *Identity and Parentage of Torrontés Cultivars in Argentina* (2003). |
| Croatia | Zinfandel is also called Tribidrag and Primitivo. Record 9703 gives the broader Balkan region. See Maletić et al., *Zinfandel, Dobričić, and Plavac mali* (2004), on the Croatian connection. |

## Questions about a specific region

| Entry | Reference region | Country | EU record |
| --- | --- | --- | --- |
| Albariño (Alvarinho 15689) | Rías Baixas | Spain | PDO-ES-A1119 |
| Grüner Veltliner 12930 | Wachau | Austria | PDO-AT-A0205 |
| Vermentino 12989 | Sardinia | Italy | PDO-IT-A1169, Vermentino di Sardegna |
| Gewürztraminer 12609 | Alsace | France | PDO-FR-A1101 |
| Muscat Blanc à Petits Grains 8193 | Samos | Greece | PDO-GR-A1564 |
| Rosé | Provence | France | PDO-FR-A0392, Côtes de Provence |
| Cabernet Franc 1927 | Chinon | France | PDO-FR-A0395 |
| Carignan 2098 | Languedoc | France | PDO-FR-A0922 |
| Grenache (Garnacha Tinta 4461) | Campo de Borja | Spain | PDO-ES-A0180 |
| Mencía 7623 | Bierzo | Spain | PDO-ES-A0615 |

## Named wines and blends

| Country | Records used for the examples |
| --- | --- |
| France | Champagne PDO-FR-A1359, Muscadet PDO-FR-A0497, Sauternes PDO-FR-A0819 |
| France | Marsanne Blend in white Hermitage PDO-FR-A1002, Rhône/GSM Blend in the southern Rhône PDO-FR-A0325, red Bordeaux Blend PDO-FR-A0821 |
| Italy | Lambrusco di Sorbara PDO-IT-A0332, Prosecco PDO-IT-A0516, Soave PDO-IT-A0472, Valpolicella Blend PDO-IT-A0442, Marsala PDO-IT-A0785, Vin Santo del Chianti PDO-IT-A1513 |
| Portugal | Madeira PDO-PT-A0038, Port PDO-PT-A1540 |
| Spain | Cava PDO-ES-A0735, Jerez-Xérès-Sherry PDO-ES-A1483 |

Lambrusco includes several grape varieties and wine denominations. Vin Santo also has several regional expressions. The examples above are individual protected names. A producer can make a Bordeaux-style blend or a blend of Grenache, Syrah and Mourvèdre outside France.
