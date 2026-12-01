// Written by tools/gen-registry.mjs. Do not edit; run `pnpm gen`.
import type { ModuleEntry } from '@pf/hub';
import thumb0 from '../../../modules/bahtinov-mask/thumbnail.png';
import thumb1 from '../../../modules/bauble/thumbnail.png';
import thumb2 from '../../../modules/bubble-pop/thumbnail.png';
import thumb3 from '../../../modules/business-card/thumbnail.png';
import thumb4 from '../../../modules/cable-organiser/thumbnail.png';
import thumb5 from '../../../modules/clicker/thumbnail.png';
import thumb6 from '../../../modules/coin-chip/thumbnail.png';
import thumb7 from '../../../modules/cookie-cutter/thumbnail.png';
import thumb8 from '../../../modules/dice-fidget/thumbnail.png';
import thumb9 from '../../../modules/foldbox/thumbnail.png';
import thumb10 from '../../../modules/frame-kit/thumbnail.png';
import thumb11 from '../../../modules/gearbox/thumbnail.png';
import thumb12 from '../../../modules/hose-adapter/thumbnail.png';
import thumb13 from '../../../modules/house-number/thumbnail.png';
import thumb14 from '../../../modules/keycap/thumbnail.png';
import thumb15 from '../../../modules/keychain-carabiner/thumbnail.png';
import thumb16 from '../../../modules/label/thumbnail.png';
import thumb17 from '../../../modules/laser-box/thumbnail.png';
import thumb18 from '../../../modules/laser-studio/thumbnail.png';
import thumb19 from '../../../modules/led-lightbox/thumbnail.png';
import thumb20 from '../../../modules/lithophane/thumbnail.png';
import thumb21 from '../../../modules/magnet/thumbnail.png';
import thumb22 from '../../../modules/name-keychain/thumbnail.png';
import thumb23 from '../../../modules/pen-topper/thumbnail.png';
import thumb24 from '../../../modules/photo-frame/thumbnail.png';
import thumb25 from '../../../modules/plant-pot/thumbnail.png';
import thumb26 from '../../../modules/screw-container/thumbnail.png';
import preset1_0 from '../../../modules/bauble/presets/asanoha.webp';
import preset1_1 from '../../../modules/bauble/presets/deco-onion.webp';
import preset1_2 from '../../../modules/bauble/presets/easter-egg.webp';
import preset1_3 from '../../../modules/bauble/presets/flat-ghost.webp';
import preset1_4 from '../../../modules/bauble/presets/flat-gingerbread.webp';
import preset1_5 from '../../../modules/bauble/presets/flat-shamrock.webp';
import preset1_6 from '../../../modules/bauble/presets/flat-snowflake.webp';
import preset1_7 from '../../../modules/bauble/presets/flat-stocking.webp';
import preset1_8 from '../../../modules/bauble/presets/gothic-bell.webp';
import preset1_9 from '../../../modules/bauble/presets/halves-asanoha.webp';
import preset1_10 from '../../../modules/bauble/presets/lace-kagome.webp';
import preset1_11 from '../../../modules/bauble/presets/lace-snowflakes.webp';
import preset1_12 from '../../../modules/bauble/presets/lit-onion.webp';
import preset1_13 from '../../../modules/bauble/presets/nordic-lantern.webp';
import preset1_14 from '../../../modules/bauble/presets/pumpkins.webp';
import preset1_15 from '../../../modules/bauble/presets/seigaiha-egg.webp';
import preset1_16 from '../../../modules/bauble/presets/snowflakes.webp';
import preset1_17 from '../../../modules/bauble/presets/topper-north.webp';
import preset1_18 from '../../../modules/bauble/presets/topper-snowflake.webp';
import preset1_19 from '../../../modules/bauble/presets/topper-star.webp';
import preset1_20 from '../../../modules/bauble/presets/tree-logo.webp';
import preset2_0 from '../../../modules/bubble-pop/presets/bar.webp';
import preset2_1 from '../../../modules/bubble-pop/presets/classic.webp';
import preset2_2 from '../../../modules/bubble-pop/presets/donut.webp';
import preset2_3 from '../../../modules/bubble-pop/presets/grid.webp';
import preset2_4 from '../../../modules/bubble-pop/presets/heart.webp';
import preset2_5 from '../../../modules/bubble-pop/presets/paw.webp';
import preset3_0 from '../../../modules/business-card/presets/band-asanoha.webp';
import preset3_1 from '../../../modules/business-card/presets/corner-qr.webp';
import preset3_2 from '../../../modules/business-card/presets/dots.webp';
import preset3_3 from '../../../modules/business-card/presets/framed-diamonds.webp';
import preset3_4 from '../../../modules/business-card/presets/half-dahlia.webp';
import preset3_5 from '../../../modules/business-card/presets/lattice.webp';
import preset3_6 from '../../../modules/business-card/presets/logo-tile.webp';
import preset3_7 from '../../../modules/business-card/presets/minimal-dark.webp';
import preset3_8 from '../../../modules/business-card/presets/monogram.webp';
import preset3_9 from '../../../modules/business-card/presets/nfc.webp';
import preset3_10 from '../../../modules/business-card/presets/orbit.webp';
import preset3_11 from '../../../modules/business-card/presets/raised-one-sided.webp';
import preset3_12 from '../../../modules/business-card/presets/sash.webp';
import preset3_13 from '../../../modules/business-card/presets/scan-back.webp';
import preset3_14 from '../../../modules/business-card/presets/split-cream.webp';
import preset3_15 from '../../../modules/business-card/presets/split-name.webp';
import preset3_16 from '../../../modules/business-card/presets/swoosh.webp';
import preset3_17 from '../../../modules/business-card/presets/tall.webp';
import preset3_18 from '../../../modules/business-card/presets/texture.webp';
import preset3_19 from '../../../modules/business-card/presets/window.webp';
import preset4_0 from '../../../modules/cable-organiser/presets/charger-strip.webp';
import preset4_1 from '../../../modules/cable-organiser/presets/charger-winder.webp';
import preset4_2 from '../../../modules/cable-organiser/presets/default.webp';
import preset4_3 from '../../../modules/cable-organiser/presets/desk-edge.webp';
import preset4_4 from '../../../modules/cable-organiser/presets/earbuds.webp';
import preset4_5 from '../../../modules/cable-organiser/presets/hdmi-tag.webp';
import preset4_6 from '../../../modules/cable-organiser/presets/screw-on.webp';
import preset4_7 from '../../../modules/cable-organiser/presets/single.webp';
import preset4_8 from '../../../modules/cable-organiser/presets/tag.webp';
import preset4_9 from '../../../modules/cable-organiser/presets/thin-desk.webp';
import preset5_0 from '../../../modules/clicker/presets/acorn-button.webp';
import preset5_1 from '../../../modules/clicker/presets/arrows.webp';
import preset5_2 from '../../../modules/clicker/presets/cactus-slice.webp';
import preset5_3 from '../../../modules/clicker/presets/icon.webp';
import preset5_4 from '../../../modules/clicker/presets/keyring.webp';
import preset5_5 from '../../../modules/clicker/presets/letter.webp';
import preset5_6 from '../../../modules/clicker/presets/model-button.webp';
import preset5_7 from '../../../modules/clicker/presets/model-slice.webp';
import preset5_8 from '../../../modules/clicker/presets/model-stand.webp';
import preset5_9 from '../../../modules/clicker/presets/name-blocks.webp';
import preset5_10 from '../../../modules/clicker/presets/owl-exploded.webp';
import preset5_11 from '../../../modules/clicker/presets/pad.webp';
import preset5_12 from '../../../modules/clicker/presets/picture.webp';
import preset5_13 from '../../../modules/clicker/presets/snowman-stand.webp';
import preset5_14 from '../../../modules/clicker/presets/trio.webp';
import preset5_15 from '../../../modules/clicker/presets/wasd.webp';
import preset6_0 from '../../../modules/coin-chip/presets/all-in.webp';
import preset6_1 from '../../../modules/coin-chip/presets/anniversary.webp';
import preset6_2 from '../../../modules/coin-chip/presets/apache-spot.webp';
import preset6_3 from '../../../modules/coin-chip/presets/arcade-token.webp';
import preset6_4 from '../../../modules/coin-chip/presets/bimetal-coin.webp';
import preset6_5 from '../../../modules/coin-chip/presets/blank-tournament.webp';
import preset6_6 from '../../../modules/coin-chip/presets/cart-token.webp';
import preset6_7 from '../../../modules/coin-chip/presets/cash-coin.webp';
import preset6_8 from '../../../modules/coin-chip/presets/challenge.webp';
import preset6_9 from '../../../modules/coin-chip/presets/chip-1.webp';
import preset6_10 from '../../../modules/coin-chip/presets/chip-100.webp';
import preset6_11 from '../../../modules/coin-chip/presets/chip-1000.webp';
import preset6_12 from '../../../modules/coin-chip/presets/chip-25.webp';
import preset6_13 from '../../../modules/coin-chip/presets/chip-5.webp';
import preset6_14 from '../../../modules/coin-chip/presets/chip-500.webp';
import preset6_15 from '../../../modules/coin-chip/presets/chore-reward.webp';
import preset6_16 from '../../../modules/coin-chip/presets/classic-eight.webp';
import preset6_17 from '../../../modules/coin-chip/presets/classic-six.webp';
import preset6_18 from '../../../modules/coin-chip/presets/coffee.webp';
import preset6_19 from '../../../modules/coin-chip/presets/corporate-award.webp';
import preset6_20 from '../../../modules/coin-chip/presets/denomination-ring.webp';
import preset6_21 from '../../../modules/coin-chip/presets/dice-ring.webp';
import preset6_22 from '../../../modules/coin-chip/presets/dinner-decider.webp';
import preset6_23 from '../../../modules/coin-chip/presets/drink.webp';
import preset6_24 from '../../../modules/coin-chip/presets/fantasy-gold.webp';
import preset6_25 from '../../../modules/coin-chip/presets/fantasy-silver.webp';
import preset6_26 from '../../../modules/coin-chip/presets/firefighter.webp';
import preset6_27 from '../../../modules/coin-chip/presets/flip.webp';
import preset6_28 from '../../../modules/coin-chip/presets/gaming-guild.webp';
import preset6_29 from '../../../modules/coin-chip/presets/graduation.webp';
import preset6_30 from '../../../modules/coin-chip/presets/heads-tails.webp';
import preset6_31 from '../../../modules/coin-chip/presets/heptagon-50.webp';
import preset6_32 from '../../../modules/coin-chip/presets/love-token.webp';
import preset6_33 from '../../../modules/coin-chip/presets/military-unit.webp';
import preset6_34 from '../../../modules/coin-chip/presets/minimal-clay.webp';
import preset6_35 from '../../../modules/coin-chip/presets/nurses.webp';
import preset6_36 from '../../../modules/coin-chip/presets/party-pass.webp';
import preset6_37 from '../../../modules/coin-chip/presets/pirate-doubloon.webp';
import preset6_38 from '../../../modules/coin-chip/presets/poker-night.webp';
import preset6_39 from '../../../modules/coin-chip/presets/police.webp';
import preset6_40 from '../../../modules/coin-chip/presets/suit-ring.webp';
import preset6_41 from '../../../modules/coin-chip/presets/summit-club.webp';
import preset6_42 from '../../../modules/coin-chip/presets/thumbs.webp';
import preset6_43 from '../../../modules/coin-chip/presets/tooth-fairy.webp';
import preset6_44 from '../../../modules/coin-chip/presets/tournament-hex.webp';
import preset6_45 from '../../../modules/coin-chip/presets/transit-token.webp';
import preset6_46 from '../../../modules/coin-chip/presets/truth-dare.webp';
import preset6_47 from '../../../modules/coin-chip/presets/two-halves.webp';
import preset6_48 from '../../../modules/coin-chip/presets/who-pays.webp';
import preset6_49 from '../../../modules/coin-chip/presets/winner.webp';
import preset6_50 from '../../../modules/coin-chip/presets/yes-no.webp';
import preset7_0 from '../../../modules/cookie-cutter/presets/bell-two-piece.webp';
import preset7_1 from '../../../modules/cookie-cutter/presets/christmas.webp';
import preset7_2 from '../../../modules/cookie-cutter/presets/gingerbread.webp';
import preset7_3 from '../../../modules/cookie-cutter/presets/grid.webp';
import preset7_4 from '../../../modules/cookie-cutter/presets/pair.webp';
import preset7_5 from '../../../modules/cookie-cutter/presets/roller.webp';
import preset7_6 from '../../../modules/cookie-cutter/presets/star.webp';
import preset7_7 from '../../../modules/cookie-cutter/presets/stencil.webp';
import preset7_8 from '../../../modules/cookie-cutter/presets/stocking-imprint.webp';
import preset7_9 from '../../../modules/cookie-cutter/presets/two-piece-gingerbread.webp';
import preset8_0 from '../../../modules/dice-fidget/presets/alphabet.webp';
import preset8_1 from '../../../modules/dice-fidget/presets/blank-hex.webp';
import preset8_2 from '../../../modules/dice-fidget/presets/d20-faces.webp';
import preset8_3 from '../../../modules/dice-fidget/presets/d4-pyramid.webp';
import preset8_4 from '../../../modules/dice-fidget/presets/default.webp';
import preset8_5 from '../../../modules/dice-fidget/presets/recessed-d8.webp';
import preset9_0 from '../../../modules/foldbox/presets/gift.webp';
import preset9_1 from '../../../modules/foldbox/presets/mailer.webp';
import preset9_2 from '../../../modules/foldbox/presets/set.webp';
import preset9_3 from '../../../modules/foldbox/presets/thanks.webp';
import preset9_4 from '../../../modules/foldbox/presets/tray.webp';
import preset9_5 from '../../../modules/foldbox/presets/window.webp';
import preset10_0 from '../../../modules/frame-kit/presets/asanoha.webp';
import preset10_1 from '../../../modules/frame-kit/presets/barnwood.webp';
import preset10_2 from '../../../modules/frame-kit/presets/deco.webp';
import preset10_3 from '../../../modules/frame-kit/presets/flagstone.webp';
import preset10_4 from '../../../modules/frame-kit/presets/garden.webp';
import preset10_5 from '../../../modules/frame-kit/presets/hammered-brass.webp';
import preset10_6 from '../../../modules/frame-kit/presets/instant-mini.webp';
import preset10_7 from '../../../modules/frame-kit/presets/linen-dots.webp';
import preset10_8 from '../../../modules/frame-kit/presets/playroom.webp';
import preset10_9 from '../../../modules/frame-kit/presets/red-rope.webp';
import preset10_10 from '../../../modules/frame-kit/presets/reeded-wall.webp';
import preset10_11 from '../../../modules/frame-kit/presets/script-inlays.webp';
import preset10_12 from '../../../modules/frame-kit/presets/shadow-box.webp';
import preset10_13 from '../../../modules/frame-kit/presets/walnut-gallery.webp';
import preset11_0 from '../../../modules/gearbox/presets/b4x4.webp';
import preset11_1 from '../../../modules/gearbox/presets/coupon.webp';
import preset11_2 from '../../../modules/gearbox/presets/crank40.webp';
import preset11_3 from '../../../modules/gearbox/presets/g20.webp';
import preset11_4 from '../../../modules/gearbox/presets/g40.webp';
import preset11_5 from '../../../modules/gearbox/presets/g60-20.webp';
import preset11_6 from '../../../modules/gearbox/presets/k.webp';
import preset11_7 from '../../../modules/gearbox/presets/kit-crank.webp';
import preset11_8 from '../../../modules/gearbox/presets/kit-escapement.webp';
import preset11_9 from '../../../modules/gearbox/presets/kit-geneva.webp';
import preset11_10 from '../../../modules/gearbox/presets/kit-motor.webp';
import preset11_11 from '../../../modules/gearbox/presets/kit-planetary.webp';
import preset11_12 from '../../../modules/gearbox/presets/kit-starter.webp';
import preset12_0 from '../../../modules/hose-adapter/presets/aquarium.webp';
import preset12_1 from '../../../modules/hose-adapter/presets/barb-reducer.webp';
import preset12_2 from '../../../modules/hose-adapter/presets/default.webp';
import preset12_3 from '../../../modules/hose-adapter/presets/dust-port.webp';
import preset12_4 from '../../../modules/hose-adapter/presets/garden-barb.webp';
import preset12_5 from '../../../modules/hose-adapter/presets/hose-cuff.webp';
import preset12_6 from '../../../modules/hose-adapter/presets/pipe-joiner.webp';
import preset12_7 from '../../../modules/hose-adapter/presets/pipe-to-hose.webp';
import preset13_0 from '../../../modules/house-number/presets/brass-plaque.webp';
import preset13_1 from '../../../modules/house-number/presets/classic.webp';
import preset13_2 from '../../../modules/house-number/presets/floating.webp';
import preset13_3 from '../../../modules/house-number/presets/office.webp';
import preset13_4 from '../../../modules/house-number/presets/street.webp';
import preset13_5 from '../../../modules/house-number/presets/strip.webp';
import preset13_6 from '../../../modules/house-number/presets/vertical.webp';
import preset14_0 from '../../../modules/keycap/presets/choc.webp';
import preset14_1 from '../../../modules/keycap/presets/enter.webp';
import preset14_2 from '../../../modules/keycap/presets/fit-test.webp';
import preset14_3 from '../../../modules/keycap/presets/homing.webp';
import preset14_4 from '../../../modules/keycap/presets/icon.webp';
import preset14_5 from '../../../modules/keycap/presets/letter.webp';
import preset14_6 from '../../../modules/keycap/presets/number-row.webp';
import preset14_7 from '../../../modules/keycap/presets/shine.webp';
import preset14_8 from '../../../modules/keycap/presets/spacebar.webp';
import preset15_0 from '../../../modules/keychain-carabiner/presets/charm.webp';
import preset15_1 from '../../../modules/keychain-carabiner/presets/classic.webp';
import preset15_2 from '../../../modules/keychain-carabiner/presets/loop.webp';
import preset15_3 from '../../../modules/keychain-carabiner/presets/one-colour.webp';
import preset15_4 from '../../../modules/keychain-carabiner/presets/pip.webp';
import preset15_5 from '../../../modules/keychain-carabiner/presets/stars.webp';
import preset15_6 from '../../../modules/keychain-carabiner/presets/swivel-charm.webp';
import preset16_0 from '../../../modules/label/presets/inlay.webp';
import preset16_1 from '../../../modules/label/presets/inserts.webp';
import preset16_2 from '../../../modules/label/presets/nuts.webp';
import preset16_3 from '../../../modules/label/presets/screw-set.webp';
import preset16_4 from '../../../modules/label/presets/screw.webp';
import preset16_5 from '../../../modules/label/presets/wide.webp';
import preset17_0 from '../../../modules/laser-box/presets/cards.webp';
import preset17_1 from '../../../modules/laser-box/presets/chest.webp';
import preset17_2 from '../../../modules/laser-box/presets/hinged.webp';
import preset17_3 from '../../../modules/laser-box/presets/jewellery.webp';
import preset17_4 from '../../../modules/laser-box/presets/keepsake.webp';
import preset17_5 from '../../../modules/laser-box/presets/lantern.webp';
import preset17_6 from '../../../modules/laser-box/presets/photos.webp';
import preset17_7 from '../../../modules/laser-box/presets/tray.webp';
import preset18_0 from '../../../modules/laser-studio/presets/artwork.webp';
import preset18_1 from '../../../modules/laser-studio/presets/bag-charm.webp';
import preset18_2 from '../../../modules/laser-studio/presets/baseball.webp';
import preset18_3 from '../../../modules/laser-studio/presets/basketball.webp';
import preset18_4 from '../../../modules/laser-studio/presets/bauble.webp';
import preset18_5 from '../../../modules/laser-studio/presets/bracelets-symbol.webp';
import preset18_6 from '../../../modules/laser-studio/presets/bracelets.webp';
import preset18_7 from '../../../modules/laser-studio/presets/calendar.webp';
import preset18_8 from '../../../modules/laser-studio/presets/card-band.webp';
import preset18_9 from '../../../modules/laser-studio/presets/card-framed.webp';
import preset18_10 from '../../../modules/laser-studio/presets/card-half.webp';
import preset18_11 from '../../../modules/laser-studio/presets/card-tall.webp';
import preset18_12 from '../../../modules/laser-studio/presets/card-tile.webp';
import preset18_13 from '../../../modules/laser-studio/presets/cards.webp';
import preset18_14 from '../../../modules/laser-studio/presets/cat.webp';
import preset18_15 from '../../../modules/laser-studio/presets/coaster.webp';
import preset18_16 from '../../../modules/laser-studio/presets/connected.webp';
import preset18_17 from '../../../modules/laser-studio/presets/couple.webp';
import preset18_18 from '../../../modules/laser-studio/presets/crossword.webp';
import preset18_19 from '../../../modules/laser-studio/presets/football.webp';
import preset18_20 from '../../../modules/laser-studio/presets/frame-hearts.webp';
import preset18_21 from '../../../modules/laser-studio/presets/frame-icons.webp';
import preset18_22 from '../../../modules/laser-studio/presets/hair-tie-card.webp';
import preset18_23 from '../../../modules/laser-studio/presets/hair-tie-holder.webp';
import preset18_24 from '../../../modules/laser-studio/presets/heart-cutout.webp';
import preset18_25 from '../../../modules/laser-studio/presets/heart-puzzle.webp';
import preset18_26 from '../../../modules/laser-studio/presets/heart-tag.webp';
import preset18_27 from '../../../modules/laser-studio/presets/house.webp';
import preset18_28 from '../../../modules/laser-studio/presets/jigsaw.webp';
import preset18_29 from '../../../modules/laser-studio/presets/layered.webp';
import preset18_30 from '../../../modules/laser-studio/presets/luggage.webp';
import preset18_31 from '../../../modules/laser-studio/presets/monogram.webp';
import preset18_32 from '../../../modules/laser-studio/presets/name-keychain.webp';
import preset18_33 from '../../../modules/laser-studio/presets/name-puzzle.webp';
import preset18_34 from '../../../modules/laser-studio/presets/ornament.webp';
import preset18_35 from '../../../modules/laser-studio/presets/pattern-svg.webp';
import preset18_36 from '../../../modules/laser-studio/presets/pattern.webp';
import preset18_37 from '../../../modules/laser-studio/presets/paw.webp';
import preset18_38 from '../../../modules/laser-studio/presets/pet-sign.webp';
import preset18_39 from '../../../modules/laser-studio/presets/pet.webp';
import preset18_40 from '../../../modules/laser-studio/presets/phone-stand.webp';
import preset18_41 from '../../../modules/laser-studio/presets/pocket-stand.webp';
import preset18_42 from '../../../modules/laser-studio/presets/qr-display-double.webp';
import preset18_43 from '../../../modules/laser-studio/presets/qr-display.webp';
import preset18_44 from '../../../modules/laser-studio/presets/qr-slot.webp';
import preset18_45 from '../../../modules/laser-studio/presets/qr-stand.webp';
import preset18_46 from '../../../modules/laser-studio/presets/qr-tent.webp';
import preset18_47 from '../../../modules/laser-studio/presets/qr.webp';
import preset18_48 from '../../../modules/laser-studio/presets/snowflake.webp';
import preset18_49 from '../../../modules/laser-studio/presets/soccer.webp';
import preset18_50 from '../../../modules/laser-studio/presets/song.webp';
import preset18_51 from '../../../modules/laser-studio/presets/stake.webp';
import preset18_52 from '../../../modules/laser-studio/presets/table-sign.webp';
import preset18_53 from '../../../modules/laser-studio/presets/tic-tac-toe.webp';
import preset18_54 from '../../../modules/laser-studio/presets/tie-holder.webp';
import preset18_55 from '../../../modules/laser-studio/presets/tiles.webp';
import preset18_56 from '../../../modules/laser-studio/presets/topper.webp';
import preset18_57 from '../../../modules/laser-studio/presets/tree.webp';
import preset18_58 from '../../../modules/laser-studio/presets/wifi-card.webp';
import preset20_0 from '../../../modules/lithophane/presets/arch.webp';
import preset20_1 from '../../../modules/lithophane/presets/cube.webp';
import preset20_2 from '../../../modules/lithophane/presets/curved.webp';
import preset20_3 from '../../../modules/lithophane/presets/cylinder.webp';
import preset20_4 from '../../../modules/lithophane/presets/globe.webp';
import preset20_5 from '../../../modules/lithophane/presets/heart.webp';
import preset20_6 from '../../../modules/lithophane/presets/hexagon.webp';
import preset20_7 from '../../../modules/lithophane/presets/keychain.webp';
import preset20_8 from '../../../modules/lithophane/presets/light-box.webp';
import preset20_9 from '../../../modules/lithophane/presets/negative.webp';
import preset20_10 from '../../../modules/lithophane/presets/night-light.webp';
import preset20_11 from '../../../modules/lithophane/presets/ornament.webp';
import preset20_12 from '../../../modules/lithophane/presets/panel.webp';
import preset20_13 from '../../../modules/lithophane/presets/shade.webp';
import preset21_0 from '../../../modules/magnet/presets/embedded.webp';
import preset21_1 from '../../../modules/magnet/presets/magnet.webp';
import preset21_2 from '../../../modules/magnet/presets/sheet.webp';
import preset21_3 from '../../../modules/magnet/presets/slider-mini.webp';
import preset21_4 from '../../../modules/magnet/presets/slider-word.webp';
import preset21_5 from '../../../modules/magnet/presets/slider.webp';
import preset21_6 from '../../../modules/magnet/presets/text.webp';
import preset22_0 from '../../../modules/name-keychain/presets/bag-tag.webp';
import preset22_1 from '../../../modules/name-keychain/presets/classic.webp';
import preset22_2 from '../../../modules/name-keychain/presets/flat-inlay.webp';
import preset22_3 from '../../../modules/name-keychain/presets/no-ams.webp';
import preset22_4 from '../../../modules/name-keychain/presets/script.webp';
import preset22_5 from '../../../modules/name-keychain/presets/three-colour.webp';
import preset23_0 from '../../../modules/pen-topper/presets/classic.webp';
import preset23_1 from '../../../modules/pen-topper/presets/drawstring.webp';
import preset23_2 from '../../../modules/pen-topper/presets/heart.webp';
import preset23_3 from '../../../modules/pen-topper/presets/pencil.webp';
import preset23_4 from '../../../modules/pen-topper/presets/straw.webp';
import preset23_5 from '../../../modules/pen-topper/presets/stylus.webp';
import preset23_6 from '../../../modules/pen-topper/presets/two-lines.webp';
import preset24_0 from '../../../modules/photo-frame/presets/arch.webp';
import preset24_1 from '../../../modules/photo-frame/presets/blobs.webp';
import preset24_2 from '../../../modules/photo-frame/presets/block.webp';
import preset24_3 from '../../../modules/photo-frame/presets/charm.webp';
import preset24_4 from '../../../modules/photo-frame/presets/checks.webp';
import preset24_5 from '../../../modules/photo-frame/presets/classic.webp';
import preset24_6 from '../../../modules/photo-frame/presets/deco.webp';
import preset24_7 from '../../../modules/photo-frame/presets/heart.webp';
import preset24_8 from '../../../modules/photo-frame/presets/i-love-you.webp';
import preset24_9 from '../../../modules/photo-frame/presets/ledge.webp';
import preset24_10 from '../../../modules/photo-frame/presets/pebble.webp';
import preset24_11 from '../../../modules/photo-frame/presets/plain.webp';
import preset24_12 from '../../../modules/photo-frame/presets/post.webp';
import preset24_13 from '../../../modules/photo-frame/presets/ric-rac.webp';
import preset24_14 from '../../../modules/photo-frame/presets/scallop.webp';
import preset24_15 from '../../../modules/photo-frame/presets/shadow-box.webp';
import preset24_16 from '../../../modules/photo-frame/presets/slim.webp';
import preset24_17 from '../../../modules/photo-frame/presets/snapshot.webp';
import preset24_18 from '../../../modules/photo-frame/presets/soft.webp';
import preset24_19 from '../../../modules/photo-frame/presets/song.webp';
import preset24_20 from '../../../modules/photo-frame/presets/squiggle.webp';
import preset24_21 from '../../../modules/photo-frame/presets/starry.webp';
import preset24_22 from '../../../modules/photo-frame/presets/stripes.webp';
import preset24_23 from '../../../modules/photo-frame/presets/studio.webp';
import preset24_24 from '../../../modules/photo-frame/presets/sweetheart.webp';
import preset24_25 from '../../../modules/photo-frame/presets/swirl.webp';
import preset24_26 from '../../../modules/photo-frame/presets/wedding.webp';
import preset25_0 from '../../../modules/plant-pot/presets/cover.webp';
import preset25_1 from '../../../modules/plant-pot/presets/default.webp';
import preset25_2 from '../../../modules/plant-pot/presets/hex-twist.webp';
import preset25_3 from '../../../modules/plant-pot/presets/spiral.webp';
import preset25_4 from '../../../modules/plant-pot/presets/square.webp';
import preset25_5 from '../../../modules/plant-pot/presets/succulent.webp';
import preset25_6 from '../../../modules/plant-pot/presets/terracotta.webp';
import preset25_7 from '../../../modules/plant-pot/presets/tiny.webp';
import preset25_8 from '../../../modules/plant-pot/presets/tray-only.webp';
import preset26_0 from '../../../modules/screw-container/presets/bottle.webp';
import preset26_1 from '../../../modules/screw-container/presets/canister.webp';
import preset26_2 from '../../../modules/screw-container/presets/capsule.webp';
import preset26_3 from '../../../modules/screw-container/presets/hex-jar.webp';
import preset26_4 from '../../../modules/screw-container/presets/kitchen-jar.webp';
import preset26_5 from '../../../modules/screw-container/presets/parts-tower.webp';
import preset26_6 from '../../../modules/screw-container/presets/pill-stack.webp';
import preset26_7 from '../../../modules/screw-container/presets/spice.webp';
import preset26_8 from '../../../modules/screw-container/presets/square-tub.webp';
import preset26_9 from '../../../modules/screw-container/presets/tea-tins.webp';
import option1_0_0 from '../../../modules/bauble/options/flatShape/bat.webp';
import option1_0_1 from '../../../modules/bauble/options/flatShape/bell.webp';
import option1_0_2 from '../../../modules/bauble/options/flatShape/bunny.webp';
import option1_0_3 from '../../../modules/bauble/options/flatShape/candy-cane.webp';
import option1_0_4 from '../../../modules/bauble/options/flatShape/egg.webp';
import option1_0_5 from '../../../modules/bauble/options/flatShape/ghost.webp';
import option1_0_6 from '../../../modules/bauble/options/flatShape/gingerbread.webp';
import option1_0_7 from '../../../modules/bauble/options/flatShape/heart.webp';
import option1_0_8 from '../../../modules/bauble/options/flatShape/jingle-bell.webp';
import option1_0_9 from '../../../modules/bauble/options/flatShape/lantern-house.webp';
import option1_0_10 from '../../../modules/bauble/options/flatShape/leaf.webp';
import option1_0_11 from '../../../modules/bauble/options/flatShape/pumpkin.webp';
import option1_0_12 from '../../../modules/bauble/options/flatShape/shamrock.webp';
import option1_0_13 from '../../../modules/bauble/options/flatShape/snowflake.webp';
import option1_0_14 from '../../../modules/bauble/options/flatShape/snowman.webp';
import option1_0_15 from '../../../modules/bauble/options/flatShape/star-of-david.webp';
import option1_0_16 from '../../../modules/bauble/options/flatShape/star.webp';
import option1_0_17 from '../../../modules/bauble/options/flatShape/stocking.webp';
import option1_0_18 from '../../../modules/bauble/options/flatShape/tree.webp';
import option1_1_0 from '../../../modules/bauble/options/japanesePattern/asanoha.webp';
import option1_1_1 from '../../../modules/bauble/options/japanesePattern/kagome.webp';
import option1_1_2 from '../../../modules/bauble/options/japanesePattern/kikko.webp';
import option1_1_3 from '../../../modules/bauble/options/japanesePattern/sakura.webp';
import option1_1_4 from '../../../modules/bauble/options/japanesePattern/seigaiha.webp';
import option1_1_5 from '../../../modules/bauble/options/japanesePattern/shippo.webp';
import option1_1_6 from '../../../modules/bauble/options/japanesePattern/tachiwaki.webp';
import option1_1_7 from '../../../modules/bauble/options/japanesePattern/uroko.webp';
import option1_1_8 from '../../../modules/bauble/options/japanesePattern/yagasuri.webp';
import option1_2_0 from '../../../modules/bauble/options/shape/bell.webp';
import option1_2_1 from '../../../modules/bauble/options/shape/custom.webp';
import option1_2_2 from '../../../modules/bauble/options/shape/egg.webp';
import option1_2_3 from '../../../modules/bauble/options/shape/halves.webp';
import option1_2_4 from '../../../modules/bauble/options/shape/icicle.webp';
import option1_2_5 from '../../../modules/bauble/options/shape/jingle-bell.webp';
import option1_2_6 from '../../../modules/bauble/options/shape/lantern.webp';
import option1_2_7 from '../../../modules/bauble/options/shape/onion.webp';
import option1_2_8 from '../../../modules/bauble/options/shape/sphere.webp';
import option1_2_9 from '../../../modules/bauble/options/shape/spinning-top.webp';
import option1_2_10 from '../../../modules/bauble/options/shape/teardrop.webp';
import option1_2_11 from '../../../modules/bauble/options/shape/tree.webp';
import option1_3_0 from '../../../modules/bauble/options/theme/art-deco.webp';
import option1_3_1 from '../../../modules/bauble/options/theme/autumn.webp';
import option1_3_2 from '../../../modules/bauble/options/theme/easter.webp';
import option1_3_3 from '../../../modules/bauble/options/theme/geometric.webp';
import option1_3_4 from '../../../modules/bauble/options/theme/gothic.webp';
import option1_3_5 from '../../../modules/bauble/options/theme/halloween.webp';
import option1_3_6 from '../../../modules/bauble/options/theme/hanukkah.webp';
import option1_3_7 from '../../../modules/bauble/options/theme/japanese.webp';
import option1_3_8 from '../../../modules/bauble/options/theme/new-year.webp';
import option1_3_9 from '../../../modules/bauble/options/theme/oriental.webp';
import option1_3_10 from '../../../modules/bauble/options/theme/plain.webp';
import option1_3_11 from '../../../modules/bauble/options/theme/scandinavian.webp';
import option1_3_12 from '../../../modules/bauble/options/theme/st-patricks.webp';
import option1_3_13 from '../../../modules/bauble/options/theme/traditional.webp';
import option1_3_14 from '../../../modules/bauble/options/theme/valentine.webp';
import option1_4_0 from '../../../modules/bauble/options/topper/beaded-finial.webp';
import option1_4_1 from '../../../modules/bauble/options/topper/classic-finial.webp';
import option1_4_2 from '../../../modules/bauble/options/topper/double-ball-finial.webp';
import option1_4_3 from '../../../modules/bauble/options/topper/north-star.webp';
import option1_4_4 from '../../../modules/bauble/options/topper/onion-finial.webp';
import option1_4_5 from '../../../modules/bauble/options/topper/palace-finial.webp';
import option1_4_6 from '../../../modules/bauble/options/topper/radiant-star.webp';
import option1_4_7 from '../../../modules/bauble/options/topper/retro-finial.webp';
import option1_4_8 from '../../../modules/bauble/options/topper/snowflake.webp';
import option1_4_9 from '../../../modules/bauble/options/topper/star.webp';

export const modules: ModuleEntry[] = [
  {
    manifest: {"id":"bahtinov-mask","name":"Bahtinov Mask","summary":"A focusing mask for your telescope from its focal length, aperture and tube: three gratings, a collar that slides on, printed or cut flat on a laser.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"mechanical","tags":["astronomy","telescope","focus","bahtinov","laser"],"exports":["3mf","stl","svg","dxf","zip"],"supersedes":["astromar-bahtinov-mask-generator","bahtinov-mask"],"credits":"Written for Print Factory from Pavel Bahtinov's published design.","license":"MIT"},
    load: () => import('../../../modules/bahtinov-mask/src/index'),
    thumbnail: thumb0,
  },
  {
    manifest: {"id":"bauble","name":"Bauble Maker","summary":"Christmas and holiday ornaments: print-in-place baubles with screw-on caps, editable node profiles and wrapped SVG/raster artwork; lace or relief patterns, flat ornaments, flat star tree toppers and turned upright finials with tree-tip sockets.","version":"1.0.0","optionPictures":[{"param":"shape"},{"param":"flatShape","with":{"product":"flat"},"view":"top"},{"param":"topper","with":{"product":"topper"}},{"param":"theme"},{"param":"japanesePattern","with":{"theme":"japanese"}}],"engine":"manifold","process":"3d-print","category":"gifts","tags":["christmas","bauble","ornament","vase mode","tree topper","halloween","easter","name","multicolour"],"exports":["3mf","stl","zip"],"license":"MIT","credits":"Feature set after DSCMaker's bauble maker (dscmaker.shop); written from scratch.","gallery":{"categories":[{"id":"bauble","label":"Baubles"},{"id":"flat","label":"Flat ornaments"},{"id":"topper","label":"Tree toppers"}]}},
    load: () => import('../../../modules/bauble/src/index'),
    thumbnail: thumb1,
    presetThumbnails: { "asanoha": preset1_0, "deco-onion": preset1_1, "easter-egg": preset1_2, "flat-ghost": preset1_3, "flat-gingerbread": preset1_4, "flat-shamrock": preset1_5, "flat-snowflake": preset1_6, "flat-stocking": preset1_7, "gothic-bell": preset1_8, "halves-asanoha": preset1_9, "lace-kagome": preset1_10, "lace-snowflakes": preset1_11, "lit-onion": preset1_12, "nordic-lantern": preset1_13, "pumpkins": preset1_14, "seigaiha-egg": preset1_15, "snowflakes": preset1_16, "topper-north": preset1_17, "topper-snowflake": preset1_18, "topper-star": preset1_19, "tree-logo": preset1_20 },
    optionThumbnails: { "flatShape": { "bat": option1_0_0, "bell": option1_0_1, "bunny": option1_0_2, "candy-cane": option1_0_3, "egg": option1_0_4, "ghost": option1_0_5, "gingerbread": option1_0_6, "heart": option1_0_7, "jingle-bell": option1_0_8, "lantern-house": option1_0_9, "leaf": option1_0_10, "pumpkin": option1_0_11, "shamrock": option1_0_12, "snowflake": option1_0_13, "snowman": option1_0_14, "star-of-david": option1_0_15, "star": option1_0_16, "stocking": option1_0_17, "tree": option1_0_18 }, "japanesePattern": { "asanoha": option1_1_0, "kagome": option1_1_1, "kikko": option1_1_2, "sakura": option1_1_3, "seigaiha": option1_1_4, "shippo": option1_1_5, "tachiwaki": option1_1_6, "uroko": option1_1_7, "yagasuri": option1_1_8 }, "shape": { "bell": option1_2_0, "custom": option1_2_1, "egg": option1_2_2, "halves": option1_2_3, "icicle": option1_2_4, "jingle-bell": option1_2_5, "lantern": option1_2_6, "onion": option1_2_7, "sphere": option1_2_8, "spinning-top": option1_2_9, "teardrop": option1_2_10, "tree": option1_2_11 }, "theme": { "art-deco": option1_3_0, "autumn": option1_3_1, "easter": option1_3_2, "geometric": option1_3_3, "gothic": option1_3_4, "halloween": option1_3_5, "hanukkah": option1_3_6, "japanese": option1_3_7, "new-year": option1_3_8, "oriental": option1_3_9, "plain": option1_3_10, "scandinavian": option1_3_11, "st-patricks": option1_3_12, "traditional": option1_3_13, "valentine": option1_3_14 }, "topper": { "beaded-finial": option1_4_0, "classic-finial": option1_4_1, "double-ball-finial": option1_4_2, "north-star": option1_4_3, "onion-finial": option1_4_4, "palace-finial": option1_4_5, "radiant-star": option1_4_6, "retro-finial": option1_4_7, "snowflake": option1_4_8, "star": option1_4_9 } },
  },
  {
    manifest: {"id":"bubble-pop","name":"Bubble Pop Fidget","summary":"A snap-through pop fidget in any shape or picture outline, with as many pop buttons as fit, printed in one go with the buttons in place.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"puzzles-games","tags":["fidget","pop","toy","picture","print-in-place"],"exports":["3mf","stl","obj","zip"],"supersedes":["bubble-pop"],"credits":"Feature set after the Vostok Labs Bubble Pop Fidget Generator; the pop mechanism and shapes are modelled for Print Factory.","license":"MIT"},
    load: () => import('../../../modules/bubble-pop/src/index'),
    thumbnail: thumb2,
    presetThumbnails: { "bar": preset2_0, "classic": preset2_1, "donut": preset2_2, "grid": preset2_3, "heart": preset2_4, "paw": preset2_5 },
  },
  {
    manifest: {"id":"business-card","name":"Business Card","summary":"Printed business cards in eighteen designs: your name and contact lines, a logo or your initials, a QR code and an NFC tag, on one face or both, raised or flush, in up to three colours.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"signs-text","tags":["business card","qr","nfc","contact","card","multicolour"],"exports":["3mf","stl","zip"],"credits":"Feature set after the Vostok Labs Business Card Generator; every design written for Print Factory. QR codes by qrcode-generator (Kazuhiko Arase, MIT). Icons from Tabler (MIT).","license":"MIT","gallery":{"view":"top","categories":[{"id":"simple","label":"Simple"},{"id":"shapes","label":"Shapes"},{"id":"patterns","label":"Patterns"},{"id":"qr","label":"QR & NFC"}]}},
    load: () => import('../../../modules/business-card/src/index'),
    thumbnail: thumb3,
    presetThumbnails: { "band-asanoha": preset3_0, "corner-qr": preset3_1, "dots": preset3_2, "framed-diamonds": preset3_3, "half-dahlia": preset3_4, "lattice": preset3_5, "logo-tile": preset3_6, "minimal-dark": preset3_7, "monogram": preset3_8, "nfc": preset3_9, "orbit": preset3_10, "raised-one-sided": preset3_11, "sash": preset3_12, "scan-back": preset3_13, "split-cream": preset3_14, "split-name": preset3_15, "swoosh": preset3_16, "tall": preset3_17, "texture": preset3_18, "window": preset3_19 },
  },
  {
    manifest: {"id":"cable-organiser","name":"Cable Organiser","summary":"Snap-in cable holders, desk-edge clips, cable winders and name tags, sized to your cables.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"storage","tags":["cable","clip","organiser","desk","winder","tag","wire"],"exports":["3mf","stl","zip"],"license":"MIT","thumbnail":{"zoom":0.95}},
    load: () => import('../../../modules/cable-organiser/src/index'),
    thumbnail: thumb4,
    presetThumbnails: { "charger-strip": preset4_0, "charger-winder": preset4_1, "default": preset4_2, "desk-edge": preset4_3, "earbuds": preset4_4, "hdmi-tag": preset4_5, "screw-on": preset4_6, "single": preset4_7, "tag": preset4_8, "thin-desk": preset4_9 },
  },
  {
    manifest: {"id":"clicker","name":"Image to Clicker","summary":"A pocket clicker around a real mechanical keyboard switch: your picture, letters, an icon or your own 3D model, one key or a row, WASD or arrows of them, with a keyring loop.","version":"1.2.0","engine":"manifold","process":"3d-print","category":"puzzles-games","tags":["fidget","clicker","switch","mx","picture","keychain"],"exports":["3mf","stl","obj","zip"],"supersedes":["clicker-generator"],"screenshots":["letter","owl-exploded"],"credits":"Feature set after the Vostok Labs Clicker Generator; body, cap and switch fit written for Print Factory from the Cherry MX dimensions.","license":"MIT","gallery":{"categories":[{"id":"pictures","label":"Pictures & letters"},{"id":"pads","label":"Keypads"},{"id":"models","label":"Your model"}]}},
    load: () => import('../../../modules/clicker/src/index'),
    thumbnail: thumb5,
    presetThumbnails: { "acorn-button": preset5_0, "arrows": preset5_1, "cactus-slice": preset5_2, "icon": preset5_3, "keyring": preset5_4, "letter": preset5_5, "model-button": preset5_6, "model-slice": preset5_7, "model-stand": preset5_8, "name-blocks": preset5_9, "owl-exploded": preset5_10, "pad": preset5_11, "picture": preset5_12, "snowman-stand": preset5_13, "trio": preset5_14, "wasd": preset5_15 },
  },
  {
    manifest: {"id":"coin-chip","name":"Coins & Poker Chips","summary":"Poker chips, challenge coins, decision coins and tokens: 51 templates, curved rim text, raised rims, reeded or notched edges, textures and multicolour 3MF.","version":"2.1.0","updated":"0.8.0","engine":"manifold","process":"3d-print","category":"gifts","tags":["poker chips","coins","challenge coins","heads tails","multicolour","two sided","text","image","vector","inlay","3mf","casino","edge stripes","dice ring","card suits","poker chips preview","rim text","reeded edge","raised rim","challenge coin","arcade token","bimetal","scalloped","polygon coin","board game coins"],"exports":["3mf","stl","obj","svg","dxf","zip"],"thumbnail":{"preset":"chip-1"},"license":"MIT","credits":"Original Print Factory generator using the bundled MIT-licensed Tabler symbols.","screenshots":["challenge","fantasy-gold"],"gallery":{"view":"top","categories":[{"id":"poker","label":"Poker"},{"id":"challenge","label":"Challenge"},{"id":"decision","label":"Decision"},{"id":"token","label":"Tokens"}]}},
    load: () => import('../../../modules/coin-chip/src/index'),
    thumbnail: thumb6,
    presetThumbnails: { "all-in": preset6_0, "anniversary": preset6_1, "apache-spot": preset6_2, "arcade-token": preset6_3, "bimetal-coin": preset6_4, "blank-tournament": preset6_5, "cart-token": preset6_6, "cash-coin": preset6_7, "challenge": preset6_8, "chip-1": preset6_9, "chip-100": preset6_10, "chip-1000": preset6_11, "chip-25": preset6_12, "chip-5": preset6_13, "chip-500": preset6_14, "chore-reward": preset6_15, "classic-eight": preset6_16, "classic-six": preset6_17, "coffee": preset6_18, "corporate-award": preset6_19, "denomination-ring": preset6_20, "dice-ring": preset6_21, "dinner-decider": preset6_22, "drink": preset6_23, "fantasy-gold": preset6_24, "fantasy-silver": preset6_25, "firefighter": preset6_26, "flip": preset6_27, "gaming-guild": preset6_28, "graduation": preset6_29, "heads-tails": preset6_30, "heptagon-50": preset6_31, "love-token": preset6_32, "military-unit": preset6_33, "minimal-clay": preset6_34, "nurses": preset6_35, "party-pass": preset6_36, "pirate-doubloon": preset6_37, "poker-night": preset6_38, "police": preset6_39, "suit-ring": preset6_40, "summit-club": preset6_41, "thumbs": preset6_42, "tooth-fairy": preset6_43, "tournament-hex": preset6_44, "transit-token": preset6_45, "truth-dare": preset6_46, "two-halves": preset6_47, "who-pays": preset6_48, "winner": preset6_49, "yes-no": preset6_50 },
  },
  {
    manifest: {"id":"cookie-cutter","name":"Cookie Cutter Studio","summary":"104 ready shapes, text, SVG or photo cookie cutters with imprint stamps; decorating stencils, texture rollers, mirrored and grid sets, alphabet exports and 1:1 PDF outlines.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"gifts","tags":["cookie cutter","baking","christmas","imprint","stamp","stencil","roller","alphabet","SVG","picture"],"exports":["3mf","stl","obj","svg","dxf","zip"],"license":"MIT","credits":"Shapes, cutter geometry and the 1:1 template were drawn for Print Factory."},
    load: () => import('../../../modules/cookie-cutter/src/index'),
    thumbnail: thumb7,
    presetThumbnails: { "bell-two-piece": preset7_0, "christmas": preset7_1, "gingerbread": preset7_2, "grid": preset7_3, "pair": preset7_4, "roller": preset7_5, "star": preset7_6, "stencil": preset7_7, "stocking-imprint": preset7_8, "two-piece-gingerbread": preset7_9 },
  },
  {
    manifest: {"id":"dice-fidget","name":"Dice Fidget","summary":"Build a polyhedral fidget with a mechanical switch on every face and individually engraved press-on panels.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"puzzles-games","tags":["dice","fidget","keyboard","mx"],"exports":["3mf","stl","zip"],"license":"MIT"},
    load: () => import('../../../modules/dice-fidget/src/index'),
    thumbnail: thumb8,
    presetThumbnails: { "alphabet": preset8_0, "blank-hex": preset8_1, "d20-faces": preset8_2, "d4-pyramid": preset8_3, "default": preset8_4, "recessed-d8": preset8_5 },
  },
  {
    manifest: {"id":"foldbox","name":"Fold-Up Box","summary":"Glue-free box nets printed flat as a thin sheet with grooved fold lines: mailers, trays and tray-and-lid sets, with a logo, window and hand holes.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"boxes","tags":["box","fold","mailer","tray","packaging","gift box"],"exports":["3mf","stl","obj","zip"],"supersedes":["foldbox"],"credits":"Feature set after the Vostok Labs Fold-Up Box Generator; nets and geometry written for Print Factory from the standard glue-free carton structures.","license":"MIT","thumbnail":{"zoom":2}},
    load: () => import('../../../modules/foldbox/src/index'),
    thumbnail: thumb9,
    presetThumbnails: { "gift": preset9_0, "mailer": preset9_1, "set": preset9_2, "thanks": preset9_3, "tray": preset9_4, "window": preset9_5 },
  },
  {
    manifest: {"id":"frame-kit","name":"Frame Kit","summary":"Picture frames printed in four mitred pieces that snap together at the corners: twelve moulding profiles, wood, stone and rope textures, patterns, words and your own vector art as multi-colour inlays or separate pieces, with a back plate, kickstand and mat.","version":"1.0.0","added":"0.9.0","related":[{"id":"photo-frame","name":"Photo Frame","why":"one-piece frames for instant film and small prints, with shapes, words and stands"}],"engine":"manifold","process":"3d-print","category":"home","tags":["picture frame","photo","frame","moulding","snap fit","multicolour","inlay","wall art","gift"],"exports":["3mf","stl","zip"],"license":"MIT","thumbnail":{"preset":"garden","zoom":1.2},"screenshots":["walnut-gallery","flagstone","asanoha","script-inlays"]},
    load: () => import('../../../modules/frame-kit/src/index'),
    thumbnail: thumb10,
    presetThumbnails: { "asanoha": preset10_0, "barnwood": preset10_1, "deco": preset10_2, "flagstone": preset10_3, "garden": preset10_4, "hammered-brass": preset10_5, "instant-mini": preset10_6, "linen-dots": preset10_7, "playroom": preset10_8, "red-rope": preset10_9, "reeded-wall": preset10_10, "script-inlays": preset10_11, "shadow-box": preset10_12, "walnut-gallery": preset10_13 },
  },
  {
    manifest: {"id":"gearbox","name":"GearBox Gear Board","summary":"Parts and kits for a modular gear board: spur gears on ball bearings, interlocking pegboard tiles, cranks, motor mounts and mechanisms, in three sizes.","version":"1.0.0","engine":"openscad","process":"3d-print","category":"mechanical","tags":["gears","gear board","mechanism","pegboard","bearings","kit","educational"],"exports":["3mf","stl","obj","zip"],"credits":"GearBox by DrFlGd: its OpenSCAD library, part table and kit catalogue, ported directly. Gears by BOSL2 (BSD-2-Clause). Rendered by OpenSCAD (GPL-2.0-or-later), loaded as a separate program.","license":"MIT","author":"DrFlGd"},
    load: () => import('../../../modules/gearbox/src/index'),
    thumbnail: thumb11,
    presetThumbnails: { "b4x4": preset11_0, "coupon": preset11_1, "crank40": preset11_2, "g20": preset11_3, "g40": preset11_4, "g60-20": preset11_5, "k": preset11_6, "kit-crank": preset11_7, "kit-escapement": preset11_8, "kit-geneva": preset11_9, "kit-motor": preset11_10, "kit-planetary": preset11_11, "kit-starter": preset11_12 },
  },
  {
    manifest: {"id":"hose-adapter","name":"Hose Adapter","summary":"Adapters between hoses, pipes and ports of any two sizes: vacuum and dust-port reducers, hose barbs, pipe joiners.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"mechanical","tags":["hose","adapter","vacuum","dust","reducer","barb","pipe","coupler"],"exports":["3mf","stl","zip"],"license":"MIT","thumbnail":{"zoom":1}},
    load: () => import('../../../modules/hose-adapter/src/index'),
    thumbnail: thumb12,
    presetThumbnails: { "aquarium": preset12_0, "barb-reducer": preset12_1, "default": preset12_2, "dust-port": preset12_3, "garden-barb": preset12_4, "hose-cuff": preset12_5, "pipe-joiner": preset12_6, "pipe-to-hose": preset12_7 },
  },
  {
    manifest: {"id":"house-number","name":"House Number","summary":"House and office number signs: one or two lines at their own sizes, plates, bands, frames, inlaid or raised numbers, and hidden keyhole mounts.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"signs-text","tags":["sign","house number","door","plaque","text"],"exports":["3mf","stl","obj","zip"],"supersedes":["house-number"],"credits":"Feature set after the Vostok Labs House & Office Number Generator; geometry written for Print Factory.","license":"MIT"},
    load: () => import('../../../modules/house-number/src/index'),
    thumbnail: thumb13,
    presetThumbnails: { "brass-plaque": preset13_0, "classic": preset13_1, "floating": preset13_2, "office": preset13_3, "street": preset13_4, "strip": preset13_5, "vertical": preset13_6 },
  },
  {
    manifest: {"id":"keycap","name":"Custom Keycap","summary":"Keycaps from 1u to a 6.5u spacebar with an icon, logo or letters inlaid, engraved or shine-through, on MX or Choc stems, with a stem fit test.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"customizers","tags":["keycap","keyboard","mx","choc","legend","shine-through"],"exports":["3mf","stl","obj","zip"],"supersedes":["keycap-generator"],"credits":"Feature set after the Vostok Labs Keycap Legend Generator; caps and geometry written for Print Factory.","license":"MIT","thumbnail":{"zoom":1.1}},
    load: () => import('../../../modules/keycap/src/index'),
    thumbnail: thumb14,
    presetThumbnails: { "choc": preset14_0, "enter": preset14_1, "fit-test": preset14_2, "homing": preset14_3, "icon": preset14_4, "letter": preset14_5, "number-row": preset14_6, "shine": preset14_7, "spacebar": preset14_8 },
  },
  {
    manifest: {"id":"keychain-carabiner","name":"Keychain Carabiner Set","summary":"A snap-hook clip with a spring gate, a chain (open links or printed already linked), connector rings and a charm, in any shape, printed flat in one job.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"keychains","tags":["carabiner","clip","chain","charm","swivel","print-in-place"],"exports":["3mf","stl","obj","zip"],"supersedes":["keychain-carabiner"],"credits":"Feature set after the Vostok Labs Keychain Carabiner Set; geometry written for Print Factory.","license":"MIT","thumbnail":{"zoom":1.6}},
    load: () => import('../../../modules/keychain-carabiner/src/index'),
    thumbnail: thumb15,
    presetThumbnails: { "charm": preset15_0, "classic": preset15_1, "loop": preset15_2, "one-colour": preset15_3, "pip": preset15_4, "stars": preset15_5, "swivel-charm": preset15_6 },
  },
  {
    manifest: {"id":"label","name":"Bin Label","summary":"Gridfinity and drawer labels: a fastener or library icon, one or two lines or a screw drawn to length, a whole drawer at once, raised, inlaid or engraved.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"storage","tags":["label","gridfinity","organiser","screws","multicolour"],"exports":["3mf","stl","zip"],"supersedes":["gridfinity-label-generator"],"credits":"Feature set after CNC Kitchen's Gridfinity Label Generator (MIT); written for Print Factory.","license":"MIT"},
    load: () => import('../../../modules/label/src/index'),
    thumbnail: thumb16,
    presetThumbnails: { "inlay": preset16_0, "inserts": preset16_1, "nuts": preset16_2, "screw-set": preset16_3, "screw": preset16_4, "wide": preset16_5 },
  },
  {
    manifest: {"id":"laser-box","name":"Laser Box","summary":"Finger-jointed boxes cut from plywood, MDF, acrylic or board: open trays, lift-off and hinged lids, and chests of drawers, with dividers, flex tabs and patterns, laid out on your sheets.","version":"1.0.0","engine":"manifold","process":"laser","category":"boxes","tags":["box","laser","finger joint","plywood","drawer","hinge","pattern"],"exports":["svg","dxf","zip"],"supersedes":["laser-box"],"credits":"Feature set after the Vostok Labs Laser Box; the joint model, box styles, patterns and packing written for Print Factory.","license":"MIT","view":"2d"},
    load: () => import('../../../modules/laser-box/src/index'),
    thumbnail: thumb17,
    presetThumbnails: { "cards": preset17_0, "chest": preset17_1, "hinged": preset17_2, "jewellery": preset17_3, "keepsake": preset17_4, "lantern": preset17_5, "photos": preset17_6, "tray": preset17_7 },
  },
  {
    manifest: {"id":"laser-studio","name":"Laser Studio","summary":"Pick a design, type your text, download the cut file: keychains, tags, charms, coasters, ornaments, cake toppers, plant stakes, place cards, QR tags and jigsaws, laid out on your sheet.","version":"1.0.0","engine":"manifold","process":"laser","view":"2d","category":"laser","tags":["laser","keychain","tag","ornament","coaster","cake topper","qr","jigsaw","place cards"],"exports":["svg","dxf","zip"],"supersedes":["laser-studio"],"credits":"Feature set after the Vostok Labs Laser Studio; every design written for Print Factory. QR codes by qrcode-generator (Kazuhiko Arase, MIT).","license":"MIT","gallery":{"view":"top","categories":[{"id":"tags","label":"Keychains & tags"},{"id":"cards","label":"Cards & signs"},{"id":"holders","label":"Stands & holders"},{"id":"decor","label":"Ornaments & décor"},{"id":"games","label":"Puzzles & games"}]}},
    load: () => import('../../../modules/laser-studio/src/index'),
    thumbnail: thumb18,
    presetThumbnails: { "artwork": preset18_0, "bag-charm": preset18_1, "baseball": preset18_2, "basketball": preset18_3, "bauble": preset18_4, "bracelets-symbol": preset18_5, "bracelets": preset18_6, "calendar": preset18_7, "card-band": preset18_8, "card-framed": preset18_9, "card-half": preset18_10, "card-tall": preset18_11, "card-tile": preset18_12, "cards": preset18_13, "cat": preset18_14, "coaster": preset18_15, "connected": preset18_16, "couple": preset18_17, "crossword": preset18_18, "football": preset18_19, "frame-hearts": preset18_20, "frame-icons": preset18_21, "hair-tie-card": preset18_22, "hair-tie-holder": preset18_23, "heart-cutout": preset18_24, "heart-puzzle": preset18_25, "heart-tag": preset18_26, "house": preset18_27, "jigsaw": preset18_28, "layered": preset18_29, "luggage": preset18_30, "monogram": preset18_31, "name-keychain": preset18_32, "name-puzzle": preset18_33, "ornament": preset18_34, "pattern-svg": preset18_35, "pattern": preset18_36, "paw": preset18_37, "pet-sign": preset18_38, "pet": preset18_39, "phone-stand": preset18_40, "pocket-stand": preset18_41, "qr-display-double": preset18_42, "qr-display": preset18_43, "qr-slot": preset18_44, "qr-stand": preset18_45, "qr-tent": preset18_46, "qr": preset18_47, "snowflake": preset18_48, "soccer": preset18_49, "song": preset18_50, "stake": preset18_51, "table-sign": preset18_52, "tic-tac-toe": preset18_53, "tie-holder": preset18_54, "tiles": preset18_55, "topper": preset18_56, "tree": preset18_57, "wifi-card": preset18_58 },
  },
  {
    manifest: {"id":"led-lightbox","name":"Image LED Lightbox","summary":"Turn a picture into a lightbox: a hollow shell with an LED ledge, and a translucent cover with the picture's colours inlaid in its face.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"vases-lamps","tags":["led","lightbox","image","sign","lamp","multicolour"],"exports":["3mf","stl","obj","zip"],"supersedes":["led-lightbox"],"credits":"Jerred's Image LED Lightbox, ported from Generator-Standalone.","license":"MIT","author":"DrFlGd"},
    load: () => import('../../../modules/led-lightbox/src/index'),
    thumbnail: thumb19,
  },
  {
    manifest: {"id":"lithophane","name":"Lithophane","summary":"Turn a photo into a lithophane that shows when lit from behind: flat in six shapes, curved, a cylinder lamp, a lamp shade with an E14 or E27 fitting, a globe or a cube lamp, with feet, a light base or a hanging hole.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"vases-lamps","tags":["lithophane","photo","lamp","night light","gift","ornament","lamp shade"],"exports":["3mf","stl","zip"],"license":"MIT","gallery":{"categories":[{"id":"flat","label":"Flat"},{"id":"lamps","label":"Lamps & curved"}]}},
    load: () => import('../../../modules/lithophane/src/index'),
    thumbnail: thumb20,
    presetThumbnails: { "arch": preset20_0, "cube": preset20_1, "curved": preset20_2, "cylinder": preset20_3, "globe": preset20_4, "heart": preset20_5, "hexagon": preset20_6, "keychain": preset20_7, "light-box": preset20_8, "negative": preset20_9, "night-light": preset20_10, "ornament": preset20_11, "panel": preset20_12, "shade": preset20_13 },
  },
  {
    manifest: {"id":"magnet","name":"Fridge Magnet & Fidget Slider","summary":"A picture or text as a fridge magnet with pockets sized for the magnets you own, or as a two-piece magnetic slider that clicks.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"gifts","tags":["magnet","fridge","fidget","slider","image","multicolour"],"exports":["3mf","stl","obj","zip"],"supersedes":["magnet-generator"],"credits":"Feature set after the Vostok Labs Image to Fridge Magnet Generator; geometry written for Print Factory.","license":"MIT","thumbnail":{"preset":"text"}},
    load: () => import('../../../modules/magnet/src/index'),
    thumbnail: thumb21,
    presetThumbnails: { "embedded": preset21_0, "magnet": preset21_1, "sheet": preset21_2, "slider-mini": preset21_3, "slider-word": preset21_4, "slider": preset21_5, "text": preset21_6 },
  },
  {
    manifest: {"id":"name-keychain","name":"Name Keychain","summary":"Name keychains and tags in any of 64 fonts: one, two or three colours, raised, inlaid or engraved letters, with or without an AMS.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"keychains","tags":["keychain","name","text","tag","multicolour"],"exports":["3mf","stl","obj","zip"],"supersedes":["name-keychain"],"credits":"Feature set after the Vostok Labs Name Keychain; geometry written for Print Factory.","license":"MIT"},
    load: () => import('../../../modules/name-keychain/src/index'),
    thumbnail: thumb22,
    presetThumbnails: { "bag-tag": preset22_0, "classic": preset22_1, "flat-inlay": preset22_2, "no-ams": preset22_3, "script": preset22_4, "three-colour": preset22_5 },
  },
  {
    manifest: {"id":"pen-topper","name":"Pen Topper","summary":"Name toppers that push onto a pen, pencil, stylus, straw or drawstring: a socket sized to what you own, with grip ribs, in any font, with a symbol.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"gifts","tags":["pen","pencil","topper","name","school","gift"],"exports":["3mf","stl","obj","zip"],"supersedes":["pen-topper"],"credits":"Feature set after the Vostok Labs Pen Topper Generator; geometry written for Print Factory.","license":"MIT"},
    load: () => import('../../../modules/pen-topper/src/index'),
    thumbnail: thumb23,
    presetThumbnails: { "classic": preset23_0, "drawstring": preset23_1, "heart": preset23_2, "pencil": preset23_3, "straw": preset23_4, "stylus": preset23_5, "two-lines": preset23_6 },
  },
  {
    manifest: {"id":"photo-frame","name":"Photo Frame","summary":"One-piece photo frames for an instant print or a small paper photo: rectangles, arches, scallops, ric-rac and squiggles, with words, a crest, bold patterns and a stand; song plaques, social posts, and ledges, pebbles and hearts a print stands in.","version":"1.0.0","related":[{"id":"frame-kit","name":"Frame Kit","why":"larger frames printed in four mitred pieces that snap together, with mouldings, textures and inlays"}],"engine":"manifold","process":"3d-print","category":"gifts","tags":["photo","frame","picture","instax","gift","fridge magnet","multicolour"],"exports":["3mf","stl","zip"],"credits":"Feature set after the Vostok Labs Photo Frames Studio; every shape, pattern and stand written for Print Factory.","license":"MIT","thumbnail":{"zoom":1.3},"gallery":{"categories":[{"id":"classic","label":"Classic"},{"id":"patterns","label":"Shapes & patterns"},{"id":"gifts","label":"Gifts"},{"id":"holders","label":"Songs, posts & holders"}]}},
    load: () => import('../../../modules/photo-frame/src/index'),
    thumbnail: thumb24,
    presetThumbnails: { "arch": preset24_0, "blobs": preset24_1, "block": preset24_2, "charm": preset24_3, "checks": preset24_4, "classic": preset24_5, "deco": preset24_6, "heart": preset24_7, "i-love-you": preset24_8, "ledge": preset24_9, "pebble": preset24_10, "plain": preset24_11, "post": preset24_12, "ric-rac": preset24_13, "scallop": preset24_14, "shadow-box": preset24_15, "slim": preset24_16, "snapshot": preset24_17, "soft": preset24_18, "song": preset24_19, "squiggle": preset24_20, "starry": preset24_21, "stripes": preset24_22, "studio": preset24_23, "sweetheart": preset24_24, "swirl": preset24_25, "wedding": preset24_26 },
  },
  {
    manifest: {"id":"plant-pot","name":"Plant Pot","summary":"Plant pots and matching drip trays: round, polygonal, fluted or scalloped, straight or twisted, with drainage holes.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"home","tags":["plant","pot","planter","tray","saucer","garden","vase"],"exports":["3mf","stl","zip"],"license":"MIT"},
    load: () => import('../../../modules/plant-pot/src/index'),
    thumbnail: thumb25,
    presetThumbnails: { "cover": preset25_0, "default": preset25_1, "hex-twist": preset25_2, "spiral": preset25_3, "square": preset25_4, "succulent": preset25_5, "terracotta": preset25_6, "tiny": preset25_7, "tray-only": preset25_8 },
  },
  {
    manifest: {"id":"screw-container","name":"Screw-Top Container","summary":"Jars, bottles, capsules and stacking tiers with lids that screw on: any size, round or polygonal, printed without supports.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"storage","tags":["container","jar","thread","screw","lid","storage","stack"],"exports":["3mf","stl","zip"],"license":"MIT"},
    load: () => import('../../../modules/screw-container/src/index'),
    thumbnail: thumb26,
    presetThumbnails: { "bottle": preset26_0, "canister": preset26_1, "capsule": preset26_2, "hex-jar": preset26_3, "kitchen-jar": preset26_4, "parts-tower": preset26_5, "pill-stack": preset26_6, "spice": preset26_7, "square-tub": preset26_8, "tea-tins": preset26_9 },
  },
];
