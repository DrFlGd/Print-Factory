// Written by tools/gen-registry.mjs. Do not edit; run `pnpm gen`.
import type { ModuleEntry } from '@pf/hub';
import thumb0 from '../../../modules/bahtinov-mask/thumbnail.png';
import thumb1 from '../../../modules/bauble/thumbnail.png';
import thumb2 from '../../../modules/braille/thumbnail.png';
import thumb3 from '../../../modules/bubble-pop/thumbnail.png';
import thumb4 from '../../../modules/business-card/thumbnail.png';
import thumb5 from '../../../modules/cable-organiser/thumbnail.png';
import thumb6 from '../../../modules/clicker/thumbnail.png';
import thumb7 from '../../../modules/coin-chip/thumbnail.png';
import thumb10 from '../../../modules/foldbox/thumbnail.png';
import thumb11 from '../../../modules/frame-kit/thumbnail.png';
import thumb12 from '../../../modules/gearbox/thumbnail.png';
import thumb13 from '../../../modules/gridfinity/thumbnail.png';
import thumb14 from '../../../modules/hose-adapter/thumbnail.png';
import thumb15 from '../../../modules/house-number/thumbnail.png';
import thumb16 from '../../../modules/keycap/thumbnail.png';
import thumb17 from '../../../modules/keychain-carabiner/thumbnail.png';
import thumb18 from '../../../modules/label/thumbnail.png';
import thumb19 from '../../../modules/laser-box/thumbnail.png';
import thumb20 from '../../../modules/laser-studio/thumbnail.png';
import thumb21 from '../../../modules/layer-art/thumbnail.png';
import thumb22 from '../../../modules/led-lightbox/thumbnail.png';
import thumb23 from '../../../modules/lithophane/thumbnail.png';
import thumb24 from '../../../modules/magnet/thumbnail.png';
import thumb25 from '../../../modules/model-base/thumbnail.png';
import thumb26 from '../../../modules/name-keychain/thumbnail.png';
import thumb27 from '../../../modules/pen-topper/thumbnail.png';
import thumb28 from '../../../modules/photo-frame/thumbnail.png';
import thumb29 from '../../../modules/plant-pot/thumbnail.png';
import thumb30 from '../../../modules/screw-container/thumbnail.png';
import thumb31 from '../../../modules/snap-dice/thumbnail.png';
import thumb32 from '../../../modules/suncatcher/thumbnail.png';
import thumb33 from '../../../modules/swatch/thumbnail.png';
import thumb34 from '../../../modules/terrain/thumbnail.png';
import thumb35 from '../../../modules/tool-insert/thumbnail.png';
import thumb36 from '../../../modules/wax-seal/thumbnail.png';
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
import preset2_0 from '../../../modules/braille/presets/jar-label.webp';
import preset2_1 from '../../../modules/braille/presets/meeting-room.webp';
import preset2_2 from '../../../modules/braille/presets/room-number.webp';
import preset2_3 from '../../../modules/braille/presets/switch.webp';
import preset2_4 from '../../../modules/braille/presets/toilets.webp';
import preset2_5 from '../../../modules/braille/presets/women.webp';
import preset3_0 from '../../../modules/bubble-pop/presets/bar.webp';
import preset3_1 from '../../../modules/bubble-pop/presets/classic.webp';
import preset3_2 from '../../../modules/bubble-pop/presets/donut.webp';
import preset3_3 from '../../../modules/bubble-pop/presets/grid.webp';
import preset3_4 from '../../../modules/bubble-pop/presets/heart.webp';
import preset3_5 from '../../../modules/bubble-pop/presets/paw.webp';
import preset4_0 from '../../../modules/business-card/presets/band-asanoha.webp';
import preset4_1 from '../../../modules/business-card/presets/corner-qr.webp';
import preset4_2 from '../../../modules/business-card/presets/dots.webp';
import preset4_3 from '../../../modules/business-card/presets/framed-diamonds.webp';
import preset4_4 from '../../../modules/business-card/presets/half-dahlia.webp';
import preset4_5 from '../../../modules/business-card/presets/lattice.webp';
import preset4_6 from '../../../modules/business-card/presets/logo-tile.webp';
import preset4_7 from '../../../modules/business-card/presets/minimal-dark.webp';
import preset4_8 from '../../../modules/business-card/presets/monogram.webp';
import preset4_9 from '../../../modules/business-card/presets/nfc.webp';
import preset4_10 from '../../../modules/business-card/presets/orbit.webp';
import preset4_11 from '../../../modules/business-card/presets/raised-one-sided.webp';
import preset4_12 from '../../../modules/business-card/presets/sash.webp';
import preset4_13 from '../../../modules/business-card/presets/scan-back.webp';
import preset4_14 from '../../../modules/business-card/presets/split-cream.webp';
import preset4_15 from '../../../modules/business-card/presets/split-name.webp';
import preset4_16 from '../../../modules/business-card/presets/swoosh.webp';
import preset4_17 from '../../../modules/business-card/presets/tall.webp';
import preset4_18 from '../../../modules/business-card/presets/texture.webp';
import preset4_19 from '../../../modules/business-card/presets/window.webp';
import preset5_0 from '../../../modules/cable-organiser/presets/charger-strip.webp';
import preset5_1 from '../../../modules/cable-organiser/presets/charger-winder.webp';
import preset5_2 from '../../../modules/cable-organiser/presets/default.webp';
import preset5_3 from '../../../modules/cable-organiser/presets/desk-edge.webp';
import preset5_4 from '../../../modules/cable-organiser/presets/earbuds.webp';
import preset5_5 from '../../../modules/cable-organiser/presets/hdmi-tag.webp';
import preset5_6 from '../../../modules/cable-organiser/presets/screw-on.webp';
import preset5_7 from '../../../modules/cable-organiser/presets/single.webp';
import preset5_8 from '../../../modules/cable-organiser/presets/tag.webp';
import preset5_9 from '../../../modules/cable-organiser/presets/thin-desk.webp';
import preset6_0 from '../../../modules/clicker/presets/acorn-button.webp';
import preset6_1 from '../../../modules/clicker/presets/arrows.webp';
import preset6_2 from '../../../modules/clicker/presets/cactus-slice.webp';
import preset6_3 from '../../../modules/clicker/presets/icon.webp';
import preset6_4 from '../../../modules/clicker/presets/keyring.webp';
import preset6_5 from '../../../modules/clicker/presets/letter.webp';
import preset6_6 from '../../../modules/clicker/presets/model-button.webp';
import preset6_7 from '../../../modules/clicker/presets/model-slice.webp';
import preset6_8 from '../../../modules/clicker/presets/model-stand.webp';
import preset6_9 from '../../../modules/clicker/presets/name-blocks.webp';
import preset6_10 from '../../../modules/clicker/presets/owl-exploded.webp';
import preset6_11 from '../../../modules/clicker/presets/pad.webp';
import preset6_12 from '../../../modules/clicker/presets/picture.webp';
import preset6_13 from '../../../modules/clicker/presets/snowman-stand.webp';
import preset6_14 from '../../../modules/clicker/presets/trio.webp';
import preset6_15 from '../../../modules/clicker/presets/wasd.webp';
import preset7_0 from '../../../modules/coin-chip/presets/all-in.webp';
import preset7_1 from '../../../modules/coin-chip/presets/anniversary.webp';
import preset7_2 from '../../../modules/coin-chip/presets/apache-spot.webp';
import preset7_3 from '../../../modules/coin-chip/presets/arcade-token.webp';
import preset7_4 from '../../../modules/coin-chip/presets/bimetal-coin.webp';
import preset7_5 from '../../../modules/coin-chip/presets/blank-tournament.webp';
import preset7_6 from '../../../modules/coin-chip/presets/cart-token.webp';
import preset7_7 from '../../../modules/coin-chip/presets/cash-coin.webp';
import preset7_8 from '../../../modules/coin-chip/presets/challenge.webp';
import preset7_9 from '../../../modules/coin-chip/presets/chip-1.webp';
import preset7_10 from '../../../modules/coin-chip/presets/chip-100.webp';
import preset7_11 from '../../../modules/coin-chip/presets/chip-1000.webp';
import preset7_12 from '../../../modules/coin-chip/presets/chip-25.webp';
import preset7_13 from '../../../modules/coin-chip/presets/chip-5.webp';
import preset7_14 from '../../../modules/coin-chip/presets/chip-500.webp';
import preset7_15 from '../../../modules/coin-chip/presets/chore-reward.webp';
import preset7_16 from '../../../modules/coin-chip/presets/classic-eight.webp';
import preset7_17 from '../../../modules/coin-chip/presets/classic-six.webp';
import preset7_18 from '../../../modules/coin-chip/presets/coffee.webp';
import preset7_19 from '../../../modules/coin-chip/presets/corporate-award.webp';
import preset7_20 from '../../../modules/coin-chip/presets/denomination-ring.webp';
import preset7_21 from '../../../modules/coin-chip/presets/dice-ring.webp';
import preset7_22 from '../../../modules/coin-chip/presets/dinner-decider.webp';
import preset7_23 from '../../../modules/coin-chip/presets/drink.webp';
import preset7_24 from '../../../modules/coin-chip/presets/fantasy-gold.webp';
import preset7_25 from '../../../modules/coin-chip/presets/fantasy-silver.webp';
import preset7_26 from '../../../modules/coin-chip/presets/firefighter.webp';
import preset7_27 from '../../../modules/coin-chip/presets/flip.webp';
import preset7_28 from '../../../modules/coin-chip/presets/gaming-guild.webp';
import preset7_29 from '../../../modules/coin-chip/presets/graduation.webp';
import preset7_30 from '../../../modules/coin-chip/presets/heads-tails.webp';
import preset7_31 from '../../../modules/coin-chip/presets/heptagon-50.webp';
import preset7_32 from '../../../modules/coin-chip/presets/love-token.webp';
import preset7_33 from '../../../modules/coin-chip/presets/military-unit.webp';
import preset7_34 from '../../../modules/coin-chip/presets/minimal-clay.webp';
import preset7_35 from '../../../modules/coin-chip/presets/nurses.webp';
import preset7_36 from '../../../modules/coin-chip/presets/party-pass.webp';
import preset7_37 from '../../../modules/coin-chip/presets/pirate-doubloon.webp';
import preset7_38 from '../../../modules/coin-chip/presets/poker-night.webp';
import preset7_39 from '../../../modules/coin-chip/presets/police.webp';
import preset7_40 from '../../../modules/coin-chip/presets/suit-ring.webp';
import preset7_41 from '../../../modules/coin-chip/presets/summit-club.webp';
import preset7_42 from '../../../modules/coin-chip/presets/thumbs.webp';
import preset7_43 from '../../../modules/coin-chip/presets/tooth-fairy.webp';
import preset7_44 from '../../../modules/coin-chip/presets/tournament-hex.webp';
import preset7_45 from '../../../modules/coin-chip/presets/transit-token.webp';
import preset7_46 from '../../../modules/coin-chip/presets/truth-dare.webp';
import preset7_47 from '../../../modules/coin-chip/presets/two-halves.webp';
import preset7_48 from '../../../modules/coin-chip/presets/who-pays.webp';
import preset7_49 from '../../../modules/coin-chip/presets/winner.webp';
import preset7_50 from '../../../modules/coin-chip/presets/yes-no.webp';
import preset8_0 from '../../../modules/cookie-cutter/presets/bell-two-piece.webp';
import preset8_1 from '../../../modules/cookie-cutter/presets/christmas.webp';
import preset8_2 from '../../../modules/cookie-cutter/presets/gingerbread.webp';
import preset8_3 from '../../../modules/cookie-cutter/presets/grid.webp';
import preset8_4 from '../../../modules/cookie-cutter/presets/pair.webp';
import preset8_5 from '../../../modules/cookie-cutter/presets/roller.webp';
import preset8_6 from '../../../modules/cookie-cutter/presets/star.webp';
import preset8_7 from '../../../modules/cookie-cutter/presets/stencil.webp';
import preset8_8 from '../../../modules/cookie-cutter/presets/stocking-imprint.webp';
import preset8_9 from '../../../modules/cookie-cutter/presets/two-piece-gingerbread.webp';
import preset10_0 from '../../../modules/foldbox/presets/gift.webp';
import preset10_1 from '../../../modules/foldbox/presets/mailer.webp';
import preset10_2 from '../../../modules/foldbox/presets/set.webp';
import preset10_3 from '../../../modules/foldbox/presets/thanks.webp';
import preset10_4 from '../../../modules/foldbox/presets/tray.webp';
import preset10_5 from '../../../modules/foldbox/presets/window.webp';
import preset11_0 from '../../../modules/frame-kit/presets/asanoha.webp';
import preset11_1 from '../../../modules/frame-kit/presets/barnwood.webp';
import preset11_2 from '../../../modules/frame-kit/presets/deco.webp';
import preset11_3 from '../../../modules/frame-kit/presets/flagstone.webp';
import preset11_4 from '../../../modules/frame-kit/presets/garden.webp';
import preset11_5 from '../../../modules/frame-kit/presets/hammered-brass.webp';
import preset11_6 from '../../../modules/frame-kit/presets/instant-mini.webp';
import preset11_7 from '../../../modules/frame-kit/presets/linen-dots.webp';
import preset11_8 from '../../../modules/frame-kit/presets/playroom.webp';
import preset11_9 from '../../../modules/frame-kit/presets/red-rope.webp';
import preset11_10 from '../../../modules/frame-kit/presets/reeded-wall.webp';
import preset11_11 from '../../../modules/frame-kit/presets/script-inlays.webp';
import preset11_12 from '../../../modules/frame-kit/presets/shadow-box.webp';
import preset11_13 from '../../../modules/frame-kit/presets/walnut-gallery.webp';
import preset12_0 from '../../../modules/gearbox/presets/b4x4.webp';
import preset12_1 from '../../../modules/gearbox/presets/coupon.webp';
import preset12_2 from '../../../modules/gearbox/presets/crank40.webp';
import preset12_3 from '../../../modules/gearbox/presets/g20.webp';
import preset12_4 from '../../../modules/gearbox/presets/g40.webp';
import preset12_5 from '../../../modules/gearbox/presets/g60-20.webp';
import preset12_6 from '../../../modules/gearbox/presets/k.webp';
import preset12_7 from '../../../modules/gearbox/presets/kit-crank.webp';
import preset12_8 from '../../../modules/gearbox/presets/kit-escapement.webp';
import preset12_9 from '../../../modules/gearbox/presets/kit-geneva.webp';
import preset12_10 from '../../../modules/gearbox/presets/kit-motor.webp';
import preset12_11 from '../../../modules/gearbox/presets/kit-planetary.webp';
import preset12_12 from '../../../modules/gearbox/presets/kit-starter.webp';
import preset13_0 from '../../../modules/gridfinity/presets/baseplate-magnets.webp';
import preset13_1 from '../../../modules/gridfinity/presets/baseplate.webp';
import preset13_2 from '../../../modules/gridfinity/presets/deep.webp';
import preset13_3 from '../../../modules/gridfinity/presets/divided.webp';
import preset13_4 from '../../../modules/gridfinity/presets/drawer.webp';
import preset13_5 from '../../../modules/gridfinity/presets/labelled.webp';
import preset13_6 from '../../../modules/gridfinity/presets/small.webp';
import preset13_7 from '../../../modules/gridfinity/presets/tray.webp';
import preset14_0 from '../../../modules/hose-adapter/presets/aquarium.webp';
import preset14_1 from '../../../modules/hose-adapter/presets/barb-reducer.webp';
import preset14_2 from '../../../modules/hose-adapter/presets/default.webp';
import preset14_3 from '../../../modules/hose-adapter/presets/dust-port.webp';
import preset14_4 from '../../../modules/hose-adapter/presets/garden-barb.webp';
import preset14_5 from '../../../modules/hose-adapter/presets/hose-cuff.webp';
import preset14_6 from '../../../modules/hose-adapter/presets/pipe-joiner.webp';
import preset14_7 from '../../../modules/hose-adapter/presets/pipe-to-hose.webp';
import preset15_0 from '../../../modules/house-number/presets/brass-plaque.webp';
import preset15_1 from '../../../modules/house-number/presets/classic.webp';
import preset15_2 from '../../../modules/house-number/presets/floating.webp';
import preset15_3 from '../../../modules/house-number/presets/office.webp';
import preset15_4 from '../../../modules/house-number/presets/street.webp';
import preset15_5 from '../../../modules/house-number/presets/strip.webp';
import preset15_6 from '../../../modules/house-number/presets/vertical.webp';
import preset16_0 from '../../../modules/keycap/presets/choc.webp';
import preset16_1 from '../../../modules/keycap/presets/enter.webp';
import preset16_2 from '../../../modules/keycap/presets/fit-test.webp';
import preset16_3 from '../../../modules/keycap/presets/homing.webp';
import preset16_4 from '../../../modules/keycap/presets/icon.webp';
import preset16_5 from '../../../modules/keycap/presets/letter.webp';
import preset16_6 from '../../../modules/keycap/presets/number-row.webp';
import preset16_7 from '../../../modules/keycap/presets/shine.webp';
import preset16_8 from '../../../modules/keycap/presets/spacebar.webp';
import preset17_0 from '../../../modules/keychain-carabiner/presets/charm.webp';
import preset17_1 from '../../../modules/keychain-carabiner/presets/classic.webp';
import preset17_2 from '../../../modules/keychain-carabiner/presets/loop.webp';
import preset17_3 from '../../../modules/keychain-carabiner/presets/one-colour.webp';
import preset17_4 from '../../../modules/keychain-carabiner/presets/pip.webp';
import preset17_5 from '../../../modules/keychain-carabiner/presets/stars.webp';
import preset17_6 from '../../../modules/keychain-carabiner/presets/swivel-charm.webp';
import preset18_0 from '../../../modules/label/presets/inlay.webp';
import preset18_1 from '../../../modules/label/presets/inserts.webp';
import preset18_2 from '../../../modules/label/presets/nuts.webp';
import preset18_3 from '../../../modules/label/presets/screw-set.webp';
import preset18_4 from '../../../modules/label/presets/screw.webp';
import preset18_5 from '../../../modules/label/presets/wide.webp';
import preset19_0 from '../../../modules/laser-box/presets/cards.webp';
import preset19_1 from '../../../modules/laser-box/presets/chest.webp';
import preset19_2 from '../../../modules/laser-box/presets/hinged.webp';
import preset19_3 from '../../../modules/laser-box/presets/jewellery.webp';
import preset19_4 from '../../../modules/laser-box/presets/keepsake.webp';
import preset19_5 from '../../../modules/laser-box/presets/lantern.webp';
import preset19_6 from '../../../modules/laser-box/presets/photos.webp';
import preset19_7 from '../../../modules/laser-box/presets/tray.webp';
import preset20_0 from '../../../modules/laser-studio/presets/artwork.webp';
import preset20_1 from '../../../modules/laser-studio/presets/bag-charm.webp';
import preset20_2 from '../../../modules/laser-studio/presets/baseball.webp';
import preset20_3 from '../../../modules/laser-studio/presets/basketball.webp';
import preset20_4 from '../../../modules/laser-studio/presets/bauble.webp';
import preset20_5 from '../../../modules/laser-studio/presets/bracelets-symbol.webp';
import preset20_6 from '../../../modules/laser-studio/presets/bracelets.webp';
import preset20_7 from '../../../modules/laser-studio/presets/calendar.webp';
import preset20_8 from '../../../modules/laser-studio/presets/card-band.webp';
import preset20_9 from '../../../modules/laser-studio/presets/card-framed.webp';
import preset20_10 from '../../../modules/laser-studio/presets/card-half.webp';
import preset20_11 from '../../../modules/laser-studio/presets/card-tall.webp';
import preset20_12 from '../../../modules/laser-studio/presets/card-tile.webp';
import preset20_13 from '../../../modules/laser-studio/presets/cards.webp';
import preset20_14 from '../../../modules/laser-studio/presets/cat.webp';
import preset20_15 from '../../../modules/laser-studio/presets/coaster.webp';
import preset20_16 from '../../../modules/laser-studio/presets/connected.webp';
import preset20_17 from '../../../modules/laser-studio/presets/couple.webp';
import preset20_18 from '../../../modules/laser-studio/presets/crossword.webp';
import preset20_19 from '../../../modules/laser-studio/presets/football.webp';
import preset20_20 from '../../../modules/laser-studio/presets/frame-hearts.webp';
import preset20_21 from '../../../modules/laser-studio/presets/frame-icons.webp';
import preset20_22 from '../../../modules/laser-studio/presets/hair-tie-card.webp';
import preset20_23 from '../../../modules/laser-studio/presets/hair-tie-holder.webp';
import preset20_24 from '../../../modules/laser-studio/presets/heart-cutout.webp';
import preset20_25 from '../../../modules/laser-studio/presets/heart-puzzle.webp';
import preset20_26 from '../../../modules/laser-studio/presets/heart-tag.webp';
import preset20_27 from '../../../modules/laser-studio/presets/house.webp';
import preset20_28 from '../../../modules/laser-studio/presets/jigsaw.webp';
import preset20_29 from '../../../modules/laser-studio/presets/layered.webp';
import preset20_30 from '../../../modules/laser-studio/presets/luggage.webp';
import preset20_31 from '../../../modules/laser-studio/presets/monogram.webp';
import preset20_32 from '../../../modules/laser-studio/presets/name-keychain.webp';
import preset20_33 from '../../../modules/laser-studio/presets/name-puzzle.webp';
import preset20_34 from '../../../modules/laser-studio/presets/ornament.webp';
import preset20_35 from '../../../modules/laser-studio/presets/pattern-svg.webp';
import preset20_36 from '../../../modules/laser-studio/presets/pattern.webp';
import preset20_37 from '../../../modules/laser-studio/presets/paw.webp';
import preset20_38 from '../../../modules/laser-studio/presets/pet-sign.webp';
import preset20_39 from '../../../modules/laser-studio/presets/pet.webp';
import preset20_40 from '../../../modules/laser-studio/presets/phone-stand.webp';
import preset20_41 from '../../../modules/laser-studio/presets/pocket-stand.webp';
import preset20_42 from '../../../modules/laser-studio/presets/qr-display-double.webp';
import preset20_43 from '../../../modules/laser-studio/presets/qr-display.webp';
import preset20_44 from '../../../modules/laser-studio/presets/qr-slot.webp';
import preset20_45 from '../../../modules/laser-studio/presets/qr-stand.webp';
import preset20_46 from '../../../modules/laser-studio/presets/qr-tent.webp';
import preset20_47 from '../../../modules/laser-studio/presets/qr.webp';
import preset20_48 from '../../../modules/laser-studio/presets/snowflake.webp';
import preset20_49 from '../../../modules/laser-studio/presets/soccer.webp';
import preset20_50 from '../../../modules/laser-studio/presets/song.webp';
import preset20_51 from '../../../modules/laser-studio/presets/stake.webp';
import preset20_52 from '../../../modules/laser-studio/presets/table-sign.webp';
import preset20_53 from '../../../modules/laser-studio/presets/tic-tac-toe.webp';
import preset20_54 from '../../../modules/laser-studio/presets/tie-holder.webp';
import preset20_55 from '../../../modules/laser-studio/presets/tiles.webp';
import preset20_56 from '../../../modules/laser-studio/presets/topper.webp';
import preset20_57 from '../../../modules/laser-studio/presets/tree.webp';
import preset20_58 from '../../../modules/laser-studio/presets/wifi-card.webp';
import preset23_0 from '../../../modules/lithophane/presets/arch.webp';
import preset23_1 from '../../../modules/lithophane/presets/cube.webp';
import preset23_2 from '../../../modules/lithophane/presets/curved.webp';
import preset23_3 from '../../../modules/lithophane/presets/cylinder.webp';
import preset23_4 from '../../../modules/lithophane/presets/globe.webp';
import preset23_5 from '../../../modules/lithophane/presets/heart.webp';
import preset23_6 from '../../../modules/lithophane/presets/hexagon.webp';
import preset23_7 from '../../../modules/lithophane/presets/keychain.webp';
import preset23_8 from '../../../modules/lithophane/presets/light-box.webp';
import preset23_9 from '../../../modules/lithophane/presets/negative.webp';
import preset23_10 from '../../../modules/lithophane/presets/night-light.webp';
import preset23_11 from '../../../modules/lithophane/presets/ornament.webp';
import preset23_12 from '../../../modules/lithophane/presets/panel.webp';
import preset23_13 from '../../../modules/lithophane/presets/shade.webp';
import preset24_0 from '../../../modules/magnet/presets/embedded.webp';
import preset24_1 from '../../../modules/magnet/presets/magnet.webp';
import preset24_2 from '../../../modules/magnet/presets/sheet.webp';
import preset24_3 from '../../../modules/magnet/presets/slider-mini.webp';
import preset24_4 from '../../../modules/magnet/presets/slider-word.webp';
import preset24_5 from '../../../modules/magnet/presets/slider.webp';
import preset24_6 from '../../../modules/magnet/presets/text.webp';
import preset26_0 from '../../../modules/name-keychain/presets/bag-tag.webp';
import preset26_1 from '../../../modules/name-keychain/presets/classic.webp';
import preset26_2 from '../../../modules/name-keychain/presets/flat-inlay.webp';
import preset26_3 from '../../../modules/name-keychain/presets/no-ams.webp';
import preset26_4 from '../../../modules/name-keychain/presets/script.webp';
import preset26_5 from '../../../modules/name-keychain/presets/three-colour.webp';
import preset27_0 from '../../../modules/pen-topper/presets/classic.webp';
import preset27_1 from '../../../modules/pen-topper/presets/drawstring.webp';
import preset27_2 from '../../../modules/pen-topper/presets/heart.webp';
import preset27_3 from '../../../modules/pen-topper/presets/pencil.webp';
import preset27_4 from '../../../modules/pen-topper/presets/straw.webp';
import preset27_5 from '../../../modules/pen-topper/presets/stylus.webp';
import preset27_6 from '../../../modules/pen-topper/presets/two-lines.webp';
import preset28_0 from '../../../modules/photo-frame/presets/arch.webp';
import preset28_1 from '../../../modules/photo-frame/presets/blobs.webp';
import preset28_2 from '../../../modules/photo-frame/presets/block.webp';
import preset28_3 from '../../../modules/photo-frame/presets/charm.webp';
import preset28_4 from '../../../modules/photo-frame/presets/checks.webp';
import preset28_5 from '../../../modules/photo-frame/presets/classic.webp';
import preset28_6 from '../../../modules/photo-frame/presets/deco.webp';
import preset28_7 from '../../../modules/photo-frame/presets/heart.webp';
import preset28_8 from '../../../modules/photo-frame/presets/i-love-you.webp';
import preset28_9 from '../../../modules/photo-frame/presets/ledge.webp';
import preset28_10 from '../../../modules/photo-frame/presets/pebble.webp';
import preset28_11 from '../../../modules/photo-frame/presets/plain.webp';
import preset28_12 from '../../../modules/photo-frame/presets/post.webp';
import preset28_13 from '../../../modules/photo-frame/presets/ric-rac.webp';
import preset28_14 from '../../../modules/photo-frame/presets/scallop.webp';
import preset28_15 from '../../../modules/photo-frame/presets/shadow-box.webp';
import preset28_16 from '../../../modules/photo-frame/presets/slim.webp';
import preset28_17 from '../../../modules/photo-frame/presets/snapshot.webp';
import preset28_18 from '../../../modules/photo-frame/presets/soft.webp';
import preset28_19 from '../../../modules/photo-frame/presets/song.webp';
import preset28_20 from '../../../modules/photo-frame/presets/squiggle.webp';
import preset28_21 from '../../../modules/photo-frame/presets/starry.webp';
import preset28_22 from '../../../modules/photo-frame/presets/stripes.webp';
import preset28_23 from '../../../modules/photo-frame/presets/studio.webp';
import preset28_24 from '../../../modules/photo-frame/presets/sweetheart.webp';
import preset28_25 from '../../../modules/photo-frame/presets/swirl.webp';
import preset28_26 from '../../../modules/photo-frame/presets/wedding.webp';
import preset29_0 from '../../../modules/plant-pot/presets/cover.webp';
import preset29_1 from '../../../modules/plant-pot/presets/default.webp';
import preset29_2 from '../../../modules/plant-pot/presets/hex-twist.webp';
import preset29_3 from '../../../modules/plant-pot/presets/spiral.webp';
import preset29_4 from '../../../modules/plant-pot/presets/square.webp';
import preset29_5 from '../../../modules/plant-pot/presets/succulent.webp';
import preset29_6 from '../../../modules/plant-pot/presets/terracotta.webp';
import preset29_7 from '../../../modules/plant-pot/presets/tiny.webp';
import preset29_8 from '../../../modules/plant-pot/presets/tray-only.webp';
import preset30_0 from '../../../modules/screw-container/presets/bottle.webp';
import preset30_1 from '../../../modules/screw-container/presets/canister.webp';
import preset30_2 from '../../../modules/screw-container/presets/capsule.webp';
import preset30_3 from '../../../modules/screw-container/presets/hex-jar.webp';
import preset30_4 from '../../../modules/screw-container/presets/kitchen-jar.webp';
import preset30_5 from '../../../modules/screw-container/presets/parts-tower.webp';
import preset30_6 from '../../../modules/screw-container/presets/pill-stack.webp';
import preset30_7 from '../../../modules/screw-container/presets/spice.webp';
import preset30_8 from '../../../modules/screw-container/presets/square-tub.webp';
import preset30_9 from '../../../modules/screw-container/presets/tea-tins.webp';
import preset31_0 from '../../../modules/snap-dice/presets/board-game.webp';
import preset31_1 from '../../../modules/snap-dice/presets/casino.webp';
import preset31_2 from '../../../modules/snap-dice/presets/chores.webp';
import preset31_3 from '../../../modules/snap-dice/presets/classic-black.webp';
import preset31_4 from '../../../modules/snap-dice/presets/comic.webp';
import preset31_5 from '../../../modules/snap-dice/presets/decision.webp';
import preset31_6 from '../../../modules/snap-dice/presets/dinner.webp';
import preset31_7 from '../../../modules/snap-dice/presets/engraved.webp';
import preset31_8 from '../../../modules/snap-dice/presets/hearts.webp';
import preset31_9 from '../../../modules/snap-dice/presets/numbers-mono.webp';
import preset31_10 from '../../../modules/snap-dice/presets/rainbow.webp';
import preset31_11 from '../../../modules/snap-dice/presets/stars.webp';
import preset32_0 from '../../../modules/suncatcher/presets/arch.webp';
import preset32_1 from '../../../modules/suncatcher/presets/harlequin.webp';
import preset32_2 from '../../../modules/suncatcher/presets/paint.webp';
import preset32_3 from '../../../modules/suncatcher/presets/picture.webp';
import preset32_4 from '../../../modules/suncatcher/presets/resin.webp';
import preset32_5 from '../../../modules/suncatcher/presets/rose-large.webp';
import preset32_6 from '../../../modules/suncatcher/presets/rose.webp';
import preset34_0 from '../../../modules/terrain/presets/climbing.webp';
import preset34_1 from '../../../modules/terrain/presets/map.webp';
import preset34_2 from '../../../modules/terrain/presets/miles.webp';
import preset34_3 from '../../../modules/terrain/presets/outline.webp';
import preset34_4 from '../../../modules/terrain/presets/profile.webp';
import preset34_5 from '../../../modules/terrain/presets/terrain-plain.webp';
import preset34_6 from '../../../modules/terrain/presets/terrain.webp';
import preset36_0 from '../../../modules/wax-seal/presets/address.webp';
import preset36_1 from '../../../modules/wax-seal/presets/clay.webp';
import preset36_2 from '../../../modules/wax-seal/presets/head.webp';
import preset36_3 from '../../../modules/wax-seal/presets/monogram.webp';
import preset36_4 from '../../../modules/wax-seal/presets/symbol.webp';
import preset36_5 from '../../../modules/wax-seal/presets/wedding.webp';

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
  },
  {
    manifest: {"id":"braille","name":"Braille Sign","summary":"Tactile signs with raised capitals and braille dots to standard sizes, an optional pictogram, and braille-only labels for jars, switches and appliances.","version":"1.0.0","added":"0.10.0","related":[{"id":"house-number","name":"House Number","why":"large outdoor signs and numbers"}],"engine":"manifold","process":"3d-print","category":"signs-text","tags":["braille","sign","tactile","accessibility","label","door sign","multicolour"],"exports":["3mf","stl","zip"],"license":"MIT","thumbnail":{"preset":"toilets","zoom":1.15},"screenshots":["meeting-room","toilets","jar-label"]},
    load: () => import('../../../modules/braille/src/index'),
    thumbnail: thumb2,
    presetThumbnails: { "jar-label": preset2_0, "meeting-room": preset2_1, "room-number": preset2_2, "switch": preset2_3, "toilets": preset2_4, "women": preset2_5 },
  },
  {
    manifest: {"id":"bubble-pop","name":"Bubble Pop Fidget","summary":"A snap-through pop fidget in any shape or picture outline, with as many pop buttons as fit, printed in one go with the buttons in place.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"puzzles-games","tags":["fidget","pop","toy","picture","print-in-place"],"exports":["3mf","stl","obj","zip"],"supersedes":["bubble-pop"],"credits":"Feature set after the Vostok Labs Bubble Pop Fidget Generator; the pop mechanism and shapes are modelled for Print Factory.","license":"MIT"},
    load: () => import('../../../modules/bubble-pop/src/index'),
    thumbnail: thumb3,
    presetThumbnails: { "bar": preset3_0, "classic": preset3_1, "donut": preset3_2, "grid": preset3_3, "heart": preset3_4, "paw": preset3_5 },
  },
  {
    manifest: {"id":"business-card","name":"Business Card","summary":"Printed business cards in eighteen designs: your name and contact lines, a logo or your initials, a QR code and an NFC tag, on one face or both, raised or flush, in up to three colours.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"signs-text","tags":["business card","qr","nfc","contact","card","multicolour"],"exports":["3mf","stl","zip"],"credits":"Feature set after the Vostok Labs Business Card Generator; every design written for Print Factory. QR codes by qrcode-generator (Kazuhiko Arase, MIT). Icons from Tabler (MIT).","license":"MIT","gallery":{"view":"top","categories":[{"id":"simple","label":"Simple"},{"id":"shapes","label":"Shapes"},{"id":"patterns","label":"Patterns"},{"id":"qr","label":"QR & NFC"}]}},
    load: () => import('../../../modules/business-card/src/index'),
    thumbnail: thumb4,
    presetThumbnails: { "band-asanoha": preset4_0, "corner-qr": preset4_1, "dots": preset4_2, "framed-diamonds": preset4_3, "half-dahlia": preset4_4, "lattice": preset4_5, "logo-tile": preset4_6, "minimal-dark": preset4_7, "monogram": preset4_8, "nfc": preset4_9, "orbit": preset4_10, "raised-one-sided": preset4_11, "sash": preset4_12, "scan-back": preset4_13, "split-cream": preset4_14, "split-name": preset4_15, "swoosh": preset4_16, "tall": preset4_17, "texture": preset4_18, "window": preset4_19 },
  },
  {
    manifest: {"id":"cable-organiser","name":"Cable Organiser","summary":"Snap-in cable holders, desk-edge clips, cable winders and name tags, sized to your cables.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"storage","tags":["cable","clip","organiser","desk","winder","tag","wire"],"exports":["3mf","stl","zip"],"license":"MIT","thumbnail":{"zoom":0.95}},
    load: () => import('../../../modules/cable-organiser/src/index'),
    thumbnail: thumb5,
    presetThumbnails: { "charger-strip": preset5_0, "charger-winder": preset5_1, "default": preset5_2, "desk-edge": preset5_3, "earbuds": preset5_4, "hdmi-tag": preset5_5, "screw-on": preset5_6, "single": preset5_7, "tag": preset5_8, "thin-desk": preset5_9 },
  },
  {
    manifest: {"id":"clicker","name":"Image to Clicker","summary":"A pocket clicker around a real mechanical keyboard switch: your picture, letters, an icon or your own 3D model, one key or a row, WASD or arrows of them, with a keyring loop.","version":"1.2.0","engine":"manifold","process":"3d-print","category":"puzzles-games","tags":["fidget","clicker","switch","mx","picture","keychain"],"exports":["3mf","stl","obj","zip"],"supersedes":["clicker-generator"],"screenshots":["letter","owl-exploded"],"credits":"Feature set after the Vostok Labs Clicker Generator; body, cap and switch fit written for Print Factory from the Cherry MX dimensions.","license":"MIT","gallery":{"categories":[{"id":"pictures","label":"Pictures & letters"},{"id":"pads","label":"Keypads"},{"id":"models","label":"Your model"}]}},
    load: () => import('../../../modules/clicker/src/index'),
    thumbnail: thumb6,
    presetThumbnails: { "acorn-button": preset6_0, "arrows": preset6_1, "cactus-slice": preset6_2, "icon": preset6_3, "keyring": preset6_4, "letter": preset6_5, "model-button": preset6_6, "model-slice": preset6_7, "model-stand": preset6_8, "name-blocks": preset6_9, "owl-exploded": preset6_10, "pad": preset6_11, "picture": preset6_12, "snowman-stand": preset6_13, "trio": preset6_14, "wasd": preset6_15 },
  },
  {
    manifest: {"id":"coin-chip","name":"Coins & Poker Chips","summary":"Poker chips, challenge coins, decision coins and tokens: 51 templates, curved rim text, raised rims, reeded or notched edges, textures and multicolour 3MF.","version":"2.1.0","updated":"0.8.0","engine":"manifold","process":"3d-print","category":"gifts","tags":["poker chips","coins","challenge coins","heads tails","multicolour","two sided","text","image","vector","inlay","3mf","casino","edge stripes","dice ring","card suits","poker chips preview","rim text","reeded edge","raised rim","challenge coin","arcade token","bimetal","scalloped","polygon coin","board game coins"],"exports":["3mf","stl","obj","svg","dxf","zip"],"thumbnail":{"preset":"chip-1"},"license":"MIT","credits":"Original Print Factory generator using the bundled MIT-licensed Tabler symbols.","screenshots":["challenge","fantasy-gold"],"gallery":{"view":"top","categories":[{"id":"poker","label":"Poker"},{"id":"challenge","label":"Challenge"},{"id":"decision","label":"Decision"},{"id":"token","label":"Tokens"}]}},
    load: () => import('../../../modules/coin-chip/src/index'),
    thumbnail: thumb7,
    presetThumbnails: { "all-in": preset7_0, "anniversary": preset7_1, "apache-spot": preset7_2, "arcade-token": preset7_3, "bimetal-coin": preset7_4, "blank-tournament": preset7_5, "cart-token": preset7_6, "cash-coin": preset7_7, "challenge": preset7_8, "chip-1": preset7_9, "chip-100": preset7_10, "chip-1000": preset7_11, "chip-25": preset7_12, "chip-5": preset7_13, "chip-500": preset7_14, "chore-reward": preset7_15, "classic-eight": preset7_16, "classic-six": preset7_17, "coffee": preset7_18, "corporate-award": preset7_19, "denomination-ring": preset7_20, "dice-ring": preset7_21, "dinner-decider": preset7_22, "drink": preset7_23, "fantasy-gold": preset7_24, "fantasy-silver": preset7_25, "firefighter": preset7_26, "flip": preset7_27, "gaming-guild": preset7_28, "graduation": preset7_29, "heads-tails": preset7_30, "heptagon-50": preset7_31, "love-token": preset7_32, "military-unit": preset7_33, "minimal-clay": preset7_34, "nurses": preset7_35, "party-pass": preset7_36, "pirate-doubloon": preset7_37, "poker-night": preset7_38, "police": preset7_39, "suit-ring": preset7_40, "summit-club": preset7_41, "thumbs": preset7_42, "tooth-fairy": preset7_43, "tournament-hex": preset7_44, "transit-token": preset7_45, "truth-dare": preset7_46, "two-halves": preset7_47, "who-pays": preset7_48, "winner": preset7_49, "yes-no": preset7_50 },
  },
  {
    manifest: {"id":"cookie-cutter","name":"Cookie Cutter Studio","summary":"104 ready shapes, text, SVG or photo cookie cutters with imprint stamps; decorating stencils, texture rollers, mirrored and grid sets, alphabet exports and 1:1 PDF outlines.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"gifts","tags":["cookie cutter","baking","christmas","imprint","stamp","stencil","roller","alphabet","SVG","picture"],"exports":["3mf","stl","obj","svg","dxf","zip"],"license":"MIT","credits":"Shapes, cutter geometry and the 1:1 template were drawn for Print Factory."},
    load: () => import('../../../modules/cookie-cutter/src/index'),
    presetThumbnails: { "bell-two-piece": preset8_0, "christmas": preset8_1, "gingerbread": preset8_2, "grid": preset8_3, "pair": preset8_4, "roller": preset8_5, "star": preset8_6, "stencil": preset8_7, "stocking-imprint": preset8_8, "two-piece-gingerbread": preset8_9 },
  },
  {
    manifest: {"id":"dice-fidget","name":"Dice Fidget","summary":"Build a polyhedral fidget with a mechanical switch on every face and individually engraved press-on panels.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"puzzles-games","tags":["dice","fidget","keyboard","mx"],"exports":["3mf","stl","zip"],"license":"MIT"},
    load: () => import('../../../modules/dice-fidget/src/index'),
  },
  {
    manifest: {"id":"foldbox","name":"Fold-Up Box","summary":"Glue-free box nets printed flat as a thin sheet with grooved fold lines: mailers, trays and tray-and-lid sets, with a logo, window and hand holes.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"boxes","tags":["box","fold","mailer","tray","packaging","gift box"],"exports":["3mf","stl","obj","zip"],"supersedes":["foldbox"],"credits":"Feature set after the Vostok Labs Fold-Up Box Generator; nets and geometry written for Print Factory from the standard glue-free carton structures.","license":"MIT","thumbnail":{"zoom":2}},
    load: () => import('../../../modules/foldbox/src/index'),
    thumbnail: thumb10,
    presetThumbnails: { "gift": preset10_0, "mailer": preset10_1, "set": preset10_2, "thanks": preset10_3, "tray": preset10_4, "window": preset10_5 },
  },
  {
    manifest: {"id":"frame-kit","name":"Frame Kit","summary":"Picture frames printed in four mitred pieces that snap together at the corners: twelve moulding profiles, wood, stone and rope textures, patterns, words and your own vector art as multi-colour inlays or separate pieces, with a back plate, kickstand and mat.","version":"1.0.0","added":"0.9.0","related":[{"id":"photo-frame","name":"Photo Frame","why":"one-piece frames for instant film and small prints, with shapes, words and stands"}],"engine":"manifold","process":"3d-print","category":"home","tags":["picture frame","photo","frame","moulding","snap fit","multicolour","inlay","wall art","gift"],"exports":["3mf","stl","zip"],"license":"MIT","thumbnail":{"preset":"garden","zoom":1.2},"screenshots":["walnut-gallery","flagstone","asanoha","script-inlays"]},
    load: () => import('../../../modules/frame-kit/src/index'),
    thumbnail: thumb11,
    presetThumbnails: { "asanoha": preset11_0, "barnwood": preset11_1, "deco": preset11_2, "flagstone": preset11_3, "garden": preset11_4, "hammered-brass": preset11_5, "instant-mini": preset11_6, "linen-dots": preset11_7, "playroom": preset11_8, "red-rope": preset11_9, "reeded-wall": preset11_10, "script-inlays": preset11_11, "shadow-box": preset11_12, "walnut-gallery": preset11_13 },
  },
  {
    manifest: {"id":"gearbox","name":"GearBox Gear Board","summary":"Parts and kits for a modular gear board: spur gears on ball bearings, interlocking pegboard tiles, cranks, motor mounts and mechanisms, in three sizes.","version":"1.0.0","engine":"openscad","process":"3d-print","category":"mechanical","tags":["gears","gear board","mechanism","pegboard","bearings","kit","educational"],"exports":["3mf","stl","obj","zip"],"credits":"GearBox by DrFlGd: its OpenSCAD library, part table and kit catalogue, ported directly. Gears by BOSL2 (BSD-2-Clause). Rendered by OpenSCAD (GPL-2.0-or-later), loaded as a separate program.","license":"MIT","author":"DrFlGd"},
    load: () => import('../../../modules/gearbox/src/index'),
    thumbnail: thumb12,
    presetThumbnails: { "b4x4": preset12_0, "coupon": preset12_1, "crank40": preset12_2, "g20": preset12_3, "g40": preset12_4, "g60-20": preset12_5, "k": preset12_6, "kit-crank": preset12_7, "kit-escapement": preset12_8, "kit-geneva": preset12_9, "kit-motor": preset12_10, "kit-planetary": preset12_11, "kit-starter": preset12_12 },
  },
  {
    manifest: {"id":"gridfinity","name":"Gridfinity Bins","summary":"Gridfinity bins and baseplates to any size: compartments, scoops, label shelves with engraved or inlaid names, magnet and screw holes, and baseplates sized to a drawer and split to fit the bed.","version":"1.0.0","added":"0.10.0","related":[{"id":"label","name":"Bin Label","why":"icon and text labels for a drawer full of bins"}],"engine":"manifold","process":"3d-print","category":"storage","tags":["gridfinity","bin","baseplate","organiser","drawer","storage","magnets","workshop"],"exports":["3mf","stl","zip"],"credits":"Gridfinity is Zack Freedman's open modular storage system (MIT). Bins and baseplates follow its published dimensions; written for Print Factory.","license":"MIT","thumbnail":{"preset":"divided","zoom":1.1},"screenshots":["divided","labelled","deep","baseplate-magnets"]},
    load: () => import('../../../modules/gridfinity/src/index'),
    thumbnail: thumb13,
    presetThumbnails: { "baseplate-magnets": preset13_0, "baseplate": preset13_1, "deep": preset13_2, "divided": preset13_3, "drawer": preset13_4, "labelled": preset13_5, "small": preset13_6, "tray": preset13_7 },
  },
  {
    manifest: {"id":"hose-adapter","name":"Hose Adapter","summary":"Adapters between hoses, pipes and ports of any two sizes: vacuum and dust-port reducers, hose barbs, pipe joiners.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"mechanical","tags":["hose","adapter","vacuum","dust","reducer","barb","pipe","coupler"],"exports":["3mf","stl","zip"],"license":"MIT","thumbnail":{"zoom":1}},
    load: () => import('../../../modules/hose-adapter/src/index'),
    thumbnail: thumb14,
    presetThumbnails: { "aquarium": preset14_0, "barb-reducer": preset14_1, "default": preset14_2, "dust-port": preset14_3, "garden-barb": preset14_4, "hose-cuff": preset14_5, "pipe-joiner": preset14_6, "pipe-to-hose": preset14_7 },
  },
  {
    manifest: {"id":"house-number","name":"House Number","summary":"House and office number signs: one or two lines at their own sizes, plates, bands, frames, inlaid or raised numbers, and hidden keyhole mounts.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"signs-text","tags":["sign","house number","door","plaque","text"],"exports":["3mf","stl","obj","zip"],"supersedes":["house-number"],"credits":"Feature set after the Vostok Labs House & Office Number Generator; geometry written for Print Factory.","license":"MIT"},
    load: () => import('../../../modules/house-number/src/index'),
    thumbnail: thumb15,
    presetThumbnails: { "brass-plaque": preset15_0, "classic": preset15_1, "floating": preset15_2, "office": preset15_3, "street": preset15_4, "strip": preset15_5, "vertical": preset15_6 },
  },
  {
    manifest: {"id":"keycap","name":"Custom Keycap","summary":"Keycaps from 1u to a 6.5u spacebar with an icon, logo or letters inlaid, engraved or shine-through, on MX or Choc stems, with a stem fit test.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"customizers","tags":["keycap","keyboard","mx","choc","legend","shine-through"],"exports":["3mf","stl","obj","zip"],"supersedes":["keycap-generator"],"credits":"Feature set after the Vostok Labs Keycap Legend Generator; caps and geometry written for Print Factory.","license":"MIT","thumbnail":{"zoom":1.1}},
    load: () => import('../../../modules/keycap/src/index'),
    thumbnail: thumb16,
    presetThumbnails: { "choc": preset16_0, "enter": preset16_1, "fit-test": preset16_2, "homing": preset16_3, "icon": preset16_4, "letter": preset16_5, "number-row": preset16_6, "shine": preset16_7, "spacebar": preset16_8 },
  },
  {
    manifest: {"id":"keychain-carabiner","name":"Keychain Carabiner Set","summary":"A snap-hook clip with a spring gate, a chain (open links or printed already linked), connector rings and a charm, in any shape, printed flat in one job.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"keychains","tags":["carabiner","clip","chain","charm","swivel","print-in-place"],"exports":["3mf","stl","obj","zip"],"supersedes":["keychain-carabiner"],"credits":"Feature set after the Vostok Labs Keychain Carabiner Set; geometry written for Print Factory.","license":"MIT","thumbnail":{"zoom":1.6}},
    load: () => import('../../../modules/keychain-carabiner/src/index'),
    thumbnail: thumb17,
    presetThumbnails: { "charm": preset17_0, "classic": preset17_1, "loop": preset17_2, "one-colour": preset17_3, "pip": preset17_4, "stars": preset17_5, "swivel-charm": preset17_6 },
  },
  {
    manifest: {"id":"label","name":"Bin Label","summary":"Gridfinity and drawer labels: a fastener or library icon, one or two lines or a screw drawn to length, a whole drawer at once, raised, inlaid or engraved.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"storage","tags":["label","gridfinity","organiser","screws","multicolour"],"exports":["3mf","stl","zip"],"supersedes":["gridfinity-label-generator"],"credits":"Feature set after CNC Kitchen's Gridfinity Label Generator (MIT); written for Print Factory.","license":"MIT"},
    load: () => import('../../../modules/label/src/index'),
    thumbnail: thumb18,
    presetThumbnails: { "inlay": preset18_0, "inserts": preset18_1, "nuts": preset18_2, "screw-set": preset18_3, "screw": preset18_4, "wide": preset18_5 },
  },
  {
    manifest: {"id":"laser-box","name":"Laser Box","summary":"Finger-jointed boxes cut from plywood, MDF, acrylic or board: open trays, lift-off and hinged lids, and chests of drawers, with dividers, flex tabs and patterns, laid out on your sheets.","version":"1.0.0","engine":"manifold","process":"laser","category":"boxes","tags":["box","laser","finger joint","plywood","drawer","hinge","pattern"],"exports":["svg","dxf","zip"],"supersedes":["laser-box"],"credits":"Feature set after the Vostok Labs Laser Box; the joint model, box styles, patterns and packing written for Print Factory.","license":"MIT","view":"2d"},
    load: () => import('../../../modules/laser-box/src/index'),
    thumbnail: thumb19,
    presetThumbnails: { "cards": preset19_0, "chest": preset19_1, "hinged": preset19_2, "jewellery": preset19_3, "keepsake": preset19_4, "lantern": preset19_5, "photos": preset19_6, "tray": preset19_7 },
  },
  {
    manifest: {"id":"laser-studio","name":"Laser Studio","summary":"Pick a design, type your text, download the cut file: keychains, tags, charms, coasters, ornaments, cake toppers, plant stakes, place cards, QR tags and jigsaws, laid out on your sheet.","version":"1.0.0","engine":"manifold","process":"laser","view":"2d","category":"laser","tags":["laser","keychain","tag","ornament","coaster","cake topper","qr","jigsaw","place cards"],"exports":["svg","dxf","zip"],"supersedes":["laser-studio"],"credits":"Feature set after the Vostok Labs Laser Studio; every design written for Print Factory. QR codes by qrcode-generator (Kazuhiko Arase, MIT).","license":"MIT","gallery":{"view":"top","categories":[{"id":"tags","label":"Keychains & tags"},{"id":"cards","label":"Cards & signs"},{"id":"holders","label":"Stands & holders"},{"id":"decor","label":"Ornaments & décor"},{"id":"games","label":"Puzzles & games"}]}},
    load: () => import('../../../modules/laser-studio/src/index'),
    thumbnail: thumb20,
    presetThumbnails: { "artwork": preset20_0, "bag-charm": preset20_1, "baseball": preset20_2, "basketball": preset20_3, "bauble": preset20_4, "bracelets-symbol": preset20_5, "bracelets": preset20_6, "calendar": preset20_7, "card-band": preset20_8, "card-framed": preset20_9, "card-half": preset20_10, "card-tall": preset20_11, "card-tile": preset20_12, "cards": preset20_13, "cat": preset20_14, "coaster": preset20_15, "connected": preset20_16, "couple": preset20_17, "crossword": preset20_18, "football": preset20_19, "frame-hearts": preset20_20, "frame-icons": preset20_21, "hair-tie-card": preset20_22, "hair-tie-holder": preset20_23, "heart-cutout": preset20_24, "heart-puzzle": preset20_25, "heart-tag": preset20_26, "house": preset20_27, "jigsaw": preset20_28, "layered": preset20_29, "luggage": preset20_30, "monogram": preset20_31, "name-keychain": preset20_32, "name-puzzle": preset20_33, "ornament": preset20_34, "pattern-svg": preset20_35, "pattern": preset20_36, "paw": preset20_37, "pet-sign": preset20_38, "pet": preset20_39, "phone-stand": preset20_40, "pocket-stand": preset20_41, "qr-display-double": preset20_42, "qr-display": preset20_43, "qr-slot": preset20_44, "qr-stand": preset20_45, "qr-tent": preset20_46, "qr": preset20_47, "snowflake": preset20_48, "soccer": preset20_49, "song": preset20_50, "stake": preset20_51, "table-sign": preset20_52, "tic-tac-toe": preset20_53, "tie-holder": preset20_54, "tiles": preset20_55, "topper": preset20_56, "tree": preset20_57, "wifi-card": preset20_58 },
  },
  {
    manifest: {"id":"layer-art","name":"Colour Layer Art","summary":"Photos as layered colour prints: brightness becomes height, and two to four filaments stacked from dark to light blend through each other into a picture. Separate parts for a multi-colour printer, or colour changes for any printer.","version":"1.0.0","added":"0.10.0","related":[{"id":"lithophane","name":"Lithophane","why":"photos that appear when lit from behind"}],"engine":"manifold","process":"3d-print","category":"home","tags":["photo","picture","wall art","multicolour","filament painting","heightmap","gift"],"exports":["3mf","stl","zip"],"license":"MIT","thumbnail":{"preset":"sunset","zoom":1.15},"screenshots":["sunset","mono","four"]},
    load: () => import('../../../modules/layer-art/src/index'),
    thumbnail: thumb21,
  },
  {
    manifest: {"id":"led-lightbox","name":"Image LED Lightbox","summary":"Turn a picture into a lightbox: a hollow shell with an LED ledge, and a translucent cover with the picture's colours inlaid in its face.","version":"1.0.0","backlit":true,"engine":"manifold","process":"3d-print","category":"vases-lamps","tags":["led","lightbox","image","sign","lamp","multicolour"],"exports":["3mf","stl","obj","zip"],"supersedes":["led-lightbox"],"credits":"Jerred's Image LED Lightbox, ported from Generator-Standalone.","license":"MIT","author":"DrFlGd"},
    load: () => import('../../../modules/led-lightbox/src/index'),
    thumbnail: thumb22,
  },
  {
    manifest: {"id":"lithophane","name":"Lithophane","summary":"Turn a photo into a lithophane that shows when lit from behind: flat in six shapes, curved, a cylinder lamp, a lamp shade with an E14 or E27 fitting, a globe or a cube lamp, with feet, a light base or a hanging hole.","version":"1.0.0","backlit":"open","engine":"manifold","process":"3d-print","category":"vases-lamps","tags":["lithophane","photo","lamp","night light","gift","ornament","lamp shade"],"exports":["3mf","stl","zip"],"license":"MIT","gallery":{"categories":[{"id":"flat","label":"Flat"},{"id":"lamps","label":"Lamps & curved"}]}},
    load: () => import('../../../modules/lithophane/src/index'),
    thumbnail: thumb23,
    presetThumbnails: { "arch": preset23_0, "cube": preset23_1, "curved": preset23_2, "cylinder": preset23_3, "globe": preset23_4, "heart": preset23_5, "hexagon": preset23_6, "keychain": preset23_7, "light-box": preset23_8, "negative": preset23_9, "night-light": preset23_10, "ornament": preset23_11, "panel": preset23_12, "shade": preset23_13 },
  },
  {
    manifest: {"id":"magnet","name":"Fridge Magnet & Fidget Slider","summary":"A picture or text as a fridge magnet with pockets sized for the magnets you own, or as a two-piece magnetic slider that clicks.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"gifts","tags":["magnet","fridge","fidget","slider","image","multicolour"],"exports":["3mf","stl","obj","zip"],"supersedes":["magnet-generator"],"credits":"Feature set after the Vostok Labs Image to Fridge Magnet Generator; geometry written for Print Factory.","license":"MIT","thumbnail":{"preset":"text"}},
    load: () => import('../../../modules/magnet/src/index'),
    thumbnail: thumb24,
    presetThumbnails: { "embedded": preset24_0, "magnet": preset24_1, "sheet": preset24_2, "slider-mini": preset24_3, "slider-word": preset24_4, "slider": preset24_5, "text": preset24_6 },
  },
  {
    manifest: {"id":"model-base","name":"Display Base","summary":"A base for any model you load: round, oval, square or hexagonal plinths sized to its footprint, with a name plate, magnet holes, and a socket so the model prints apart and glues in.","version":"1.0.0","added":"0.10.0","engine":"manifold","process":"3d-print","category":"gifts","tags":["base","plinth","stand","display","miniature","figure","trophy","name plate","magnets"],"exports":["3mf","stl","zip"],"license":"MIT","thumbnail":{"preset":"plaque","zoom":1.2},"screenshots":["round","plaque","socket"]},
    load: () => import('../../../modules/model-base/src/index'),
    thumbnail: thumb25,
  },
  {
    manifest: {"id":"name-keychain","name":"Name Keychain","summary":"Name keychains and tags in any of 64 fonts: one, two or three colours, raised, inlaid or engraved letters, with or without an AMS.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"keychains","tags":["keychain","name","text","tag","multicolour"],"exports":["3mf","stl","obj","zip"],"supersedes":["name-keychain"],"credits":"Feature set after the Vostok Labs Name Keychain; geometry written for Print Factory.","license":"MIT"},
    load: () => import('../../../modules/name-keychain/src/index'),
    thumbnail: thumb26,
    presetThumbnails: { "bag-tag": preset26_0, "classic": preset26_1, "flat-inlay": preset26_2, "no-ams": preset26_3, "script": preset26_4, "three-colour": preset26_5 },
  },
  {
    manifest: {"id":"pen-topper","name":"Pen Topper","summary":"Name toppers that push onto a pen, pencil, stylus, straw or drawstring: a socket sized to what you own, with grip ribs, in any font, with a symbol.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"gifts","tags":["pen","pencil","topper","name","school","gift"],"exports":["3mf","stl","obj","zip"],"supersedes":["pen-topper"],"credits":"Feature set after the Vostok Labs Pen Topper Generator; geometry written for Print Factory.","license":"MIT"},
    load: () => import('../../../modules/pen-topper/src/index'),
    thumbnail: thumb27,
    presetThumbnails: { "classic": preset27_0, "drawstring": preset27_1, "heart": preset27_2, "pencil": preset27_3, "straw": preset27_4, "stylus": preset27_5, "two-lines": preset27_6 },
  },
  {
    manifest: {"id":"photo-frame","name":"Photo Frame","summary":"One-piece photo frames for an instant print or a small paper photo: rectangles, arches, scallops, ric-rac and squiggles, with words, a crest, bold patterns and a stand; song plaques, social posts, and ledges, pebbles and hearts a print stands in.","version":"1.0.0","related":[{"id":"frame-kit","name":"Frame Kit","why":"larger frames printed in four mitred pieces that snap together, with mouldings, textures and inlays"}],"engine":"manifold","process":"3d-print","category":"gifts","tags":["photo","frame","picture","instax","gift","fridge magnet","multicolour"],"exports":["3mf","stl","zip"],"credits":"Feature set after the Vostok Labs Photo Frames Studio; every shape, pattern and stand written for Print Factory.","license":"MIT","thumbnail":{"zoom":1.3},"gallery":{"categories":[{"id":"classic","label":"Classic"},{"id":"patterns","label":"Shapes & patterns"},{"id":"gifts","label":"Gifts"},{"id":"holders","label":"Songs, posts & holders"}]}},
    load: () => import('../../../modules/photo-frame/src/index'),
    thumbnail: thumb28,
    presetThumbnails: { "arch": preset28_0, "blobs": preset28_1, "block": preset28_2, "charm": preset28_3, "checks": preset28_4, "classic": preset28_5, "deco": preset28_6, "heart": preset28_7, "i-love-you": preset28_8, "ledge": preset28_9, "pebble": preset28_10, "plain": preset28_11, "post": preset28_12, "ric-rac": preset28_13, "scallop": preset28_14, "shadow-box": preset28_15, "slim": preset28_16, "snapshot": preset28_17, "soft": preset28_18, "song": preset28_19, "squiggle": preset28_20, "starry": preset28_21, "stripes": preset28_22, "studio": preset28_23, "sweetheart": preset28_24, "swirl": preset28_25, "wedding": preset28_26 },
  },
  {
    manifest: {"id":"plant-pot","name":"Plant Pot","summary":"Plant pots and matching drip trays: round, polygonal, fluted or scalloped, straight or twisted, with drainage holes.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"home","tags":["plant","pot","planter","tray","saucer","garden","vase"],"exports":["3mf","stl","zip"],"license":"MIT"},
    load: () => import('../../../modules/plant-pot/src/index'),
    thumbnail: thumb29,
    presetThumbnails: { "cover": preset29_0, "default": preset29_1, "hex-twist": preset29_2, "spiral": preset29_3, "square": preset29_4, "succulent": preset29_5, "terracotta": preset29_6, "tiny": preset29_7, "tray-only": preset29_8 },
  },
  {
    manifest: {"id":"screw-container","name":"Screw-Top Container","summary":"Jars, bottles, capsules and stacking tiers with lids that screw on: any size, round or polygonal, printed without supports.","version":"1.0.0","engine":"manifold","process":"3d-print","category":"storage","tags":["container","jar","thread","screw","lid","storage","stack"],"exports":["3mf","stl","zip"],"license":"MIT"},
    load: () => import('../../../modules/screw-container/src/index'),
    thumbnail: thumb30,
    presetThumbnails: { "bottle": preset30_0, "canister": preset30_1, "capsule": preset30_2, "hex-jar": preset30_3, "kitchen-jar": preset30_4, "parts-tower": preset30_5, "pill-stack": preset30_6, "spice": preset30_7, "square-tub": preset30_8, "tea-tins": preset30_9 },
  },
  {
    manifest: {"id":"snap-dice","name":"Snap-Together Dice","summary":"A six-sided die printed as six identical faces that snap together with angled pins: pips, numbers or your own words, in a different colour on every face, with every face printed flat on the bed.","version":"1.0.0","added":"0.11.0","related":[{"id":"dice-fidget","name":"Dice Fidget","why":"polyhedral dice with a keyboard switch under every face"}],"engine":"manifold","process":"3d-print","category":"puzzles-games","tags":["dice","die","d6","board games","snap fit","multicolour","inlay","pips","numbers","party","gift"],"exports":["3mf","stl","zip"],"license":"MIT","thumbnail":{"preset":"rainbow","zoom":1.3},"screenshots":["rainbow","comic","classic-black","chores"],"gallery":{"parts":"preview","categories":[{"id":"pips","label":"Pips"},{"id":"numbers","label":"Numbers"},{"id":"words","label":"Words"}]}},
    load: () => import('../../../modules/snap-dice/src/index'),
    thumbnail: thumb31,
    presetThumbnails: { "board-game": preset31_0, "casino": preset31_1, "chores": preset31_2, "classic-black": preset31_3, "comic": preset31_4, "decision": preset31_5, "dinner": preset31_6, "engraved": preset31_7, "hearts": preset31_8, "numbers-mono": preset31_9, "rainbow": preset31_10, "stars": preset31_11 },
  },
  {
    manifest: {"id":"suncatcher","name":"Stained-Glass Suncatcher","summary":"Suncatchers and window panels like stained glass: a picture traced into coloured panes, or a rose window or harlequin pattern, held in dark lead lines with a hanging loop, printed in translucent filament or filled with resin.","version":"1.0.0","added":"0.10.0","related":[{"id":"lithophane","name":"Lithophane","why":"photos that appear when lit from behind"}],"engine":"manifold","process":"3d-print","category":"home","tags":["suncatcher","stained glass","window","translucent","multicolour","picture","gift"],"exports":["3mf","stl","zip"],"license":"MIT","backlit":true,"thumbnail":{"preset":"rose","zoom":1.15},"screenshots":["rose","harlequin","arch","resin"]},
    load: () => import('../../../modules/suncatcher/src/index'),
    thumbnail: thumb32,
    presetThumbnails: { "arch": preset32_0, "harlequin": preset32_1, "paint": preset32_2, "picture": preset32_3, "resin": preset32_4, "rose-large": preset32_5, "rose": preset32_6 },
  },
  {
    manifest: {"id":"swatch","name":"Filament Swatch","summary":"Swatch cards for every spool, with the name, temperatures and a staircase of layer thicknesses to show how it lets light through, and a fit-test card that tells you the fit offset for Settings.","version":"1.0.0","added":"0.10.0","engine":"manifold","process":"3d-print","category":"mechanical","tags":["filament","swatch","colour","sample","calibration","fit test","tolerance","workshop"],"exports":["3mf","stl","zip"],"license":"MIT","thumbnail":{"preset":"pla-red","zoom":1.2},"screenshots":["pla-red","petg","fit-test"]},
    load: () => import('../../../modules/swatch/src/index'),
    thumbnail: thumb33,
  },
  {
    manifest: {"id":"terrain","name":"Route and Terrain","summary":"Your run, ride or hike from a GPX file as a raised route on a map plate or an elevation-profile plaque with its distance and climb, and terrain models from a heightmap with colour bands by height.","version":"1.0.0","added":"0.10.0","engine":"manifold","process":"3d-print","category":"gifts","tags":["gpx","route","map","running","cycling","hiking","elevation","terrain","heightmap","medal"],"exports":["3mf","stl","zip"],"license":"MIT","thumbnail":{"preset":"climbing","zoom":1.3},"screenshots":["map","profile","terrain"]},
    load: () => import('../../../modules/terrain/src/index'),
    thumbnail: thumb34,
    presetThumbnails: { "climbing": preset34_0, "map": preset34_1, "miles": preset34_2, "outline": preset34_3, "profile": preset34_4, "terrain-plain": preset34_5, "terrain": preset34_6 },
  },
  {
    manifest: {"id":"tool-insert","name":"Tool Drawer Insert","summary":"Drawer inserts with a pocket for every tool, traced from a photo of the tools on a sheet of paper: finger notches, a contrasting top layer that shows what is missing, any size.","version":"1.0.0","added":"0.10.0","engine":"manifold","process":"3d-print","category":"storage","tags":["tools","drawer","insert","shadow board","organiser","workshop","photo"],"exports":["3mf","stl","zip"],"license":"MIT","thumbnail":{"preset":"pliers","zoom":1.1},"screenshots":["pliers","shadow"]},
    load: () => import('../../../modules/tool-insert/src/index'),
    thumbnail: thumb35,
  },
  {
    manifest: {"id":"wax-seal","name":"Wax Seal and Stamp","summary":"Wax seals with a monogram, a symbol or words, cut in reverse so the impression reads true, on a knob or a turned handle; and rectangular stamps for ink, clay and soap.","version":"1.0.0","added":"0.10.0","engine":"manifold","process":"3d-print","category":"gifts","tags":["wax seal","stamp","monogram","seal","clay","soap","wedding","stationery"],"exports":["3mf","stl","zip"],"license":"MIT","thumbnail":{"preset":"head","zoom":1.2},"screenshots":["monogram","symbol","address"],"gallery":{"view":"top"}},
    load: () => import('../../../modules/wax-seal/src/index'),
    thumbnail: thumb36,
    presetThumbnails: { "address": preset36_0, "clay": preset36_1, "head": preset36_2, "monogram": preset36_3, "symbol": preset36_4, "wedding": preset36_5 },
  },
];
