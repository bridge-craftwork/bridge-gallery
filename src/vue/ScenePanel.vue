<template>
  <div :class="['bg-panel bg-abs', panel.floating && 'floating', panel.compact && 'compact']" :style="box(panel)">
    <template v-for="(b, bi) in panel.blocks" :key="bi">
      <h3 v-if="b.type === 'title'">{{ b.text }}</h3>
      <div v-else-if="b.type === 'callout'" class="callout">{{ b.text }}</div>
      <div v-else-if="b.type === 'text'" class="text">
        <p v-for="(para, pi) in b.paragraphs" :key="pi"><SuitText :text="para" /></p>
      </div>
      <div v-else-if="b.type === 'notice'" :class="`notice ${b.tone}`">{{ b.text }}</div>
      <div v-else-if="b.type === 'claim'" class="claimbox">
        <div class="cq">{{ b.question }}</div>
        <div class="options">
          <span v-for="x in b.options" :key="x.value" :class="cx('opt', x.on && 'on')" data-act="claimtricks" :data-value="x.value">{{ x.value }}</span>
        </div>
        <div class="pbuttons">
          <span class="btn primary" data-act="action" data-id="claim-send">{{ b.send }}</span>
          <span class="btn plain" data-act="action" data-id="claim-cancel">Cancel</span>
        </div>
        <div v-if="b.error" class="notice error">{{ b.error }}</div>
      </div>
      <div v-else-if="b.type === 'list'" class="list">
        <div v-for="(line, li) in b.lines" :key="li" :class="cx('li', line.lobby && 'drag')" :data-drag="line.lobby ? 'lobby' : null" :data-sub="line.lobby || null" :data-name="line.lobby ? line.name : null"><SuitText :text="line.text ?? line" /></div>
      </div>
      <AuctionGrid v-else-if="b.type === 'auction'" :g="b" />
      <BiddingBox v-else-if="b.type === 'biddingbox'" :b="b" />
      <div v-else-if="b.type === 'tabs'" class="ptabs">
        <span v-for="x in b.items" :key="x.id" :class="cx('ptab', x.id === b.active && 'on', x.planned && 'planned')" data-act="tab" :data-value="x.id">{{ x.label }}<span v-if="x.count" class="count">{{ x.count }}</span></span>
      </div>
      <div v-else-if="b.type === 'status'" class="statusgrid">
        <span
          v-for="c in b.cells"
          :key="c.table"
          :class="cx('st', c.kind, c.slow && 'slow', c.help && 'help', c.sel && 'sel')"
          data-act="jump"
          :data-table="c.table"
          :data-tip="c.tip" :aria-label="c.tip"
        >
          <span class="n">{{ c.n }}</span>
          <span class="c">{{ c.code }}</span>
        </span>
      </div>
      <div v-else-if="b.type === 'dd'" class="ddwrap">
        <div class="ddcap">Double dummy</div>
        <table class="ddt">
          <tbody>
            <tr>
              <th />
              <th v-for="c in b.columns" :key="c.s" :class="c.red ? 'red' : null">{{ c.symbol }}</th>
            </tr>
            <tr v-for="r in b.rows" :key="r.seat">
              <th class="seat">{{ r.seat }}</th>
              <td v-for="(c, ci) in r.cells" :key="ci" :class="c.hit ? 'hit' : null">{{ c.v }}</td>
            </tr>
          </tbody>
        </table>
        <div v-if="b.par" class="ddpar">
          <span class="pk">Par</span>
          <span v-for="(p, pi) in b.par.items" :key="pi" class="pitem">
            <span class="plev">{{ p.level }}</span>
            <span :class="p.red ? 'psym red' : 'psym'">{{ p.symbol }}</span>
            <span v-if="p.x" class="px">{{ p.x }}</span>
            <span class="pby">{{ p.by }}</span>
            <span class="pres">{{ p.result }}</span>
          </span>
          <span class="pscore">{{ b.par.score }}</span>
        </div>
      </div>
      <div v-else-if="b.type === 'tricklist'" class="tricklist">
        <div class="tlhead">
          <b>{{ b.head }}</b>
          <span class="tlsub">{{ b.sub }}</span>
        </div>
        <div class="tlrows">
          <div class="tlrow th">
            <span v-for="(c, ci) in b.cols" :key="ci" :class="ci === 0 ? 'tln' : ci > 4 ? 'tlt' : 'tlc'">{{ c }}</span>
          </div>
          <div v-for="r in b.rows" :key="r.n" :class="cx('tlrow', r.focus && 'focus')" data-act="trick" :data-n="r.n" :aria-label="r.tip">
            <span class="tln">{{ r.n }}</span>
            <span v-for="(c, ci) in r.cards" :key="ci" :class="cx('tlc', c.red && 'red', c.lead && 'lead', c.win && 'win')"><i v-if="c.seat">{{ c.seat }}</i>{{ c.symbol + c.rank }}</span>
            <span class="tlt">{{ r.ns }}</span>
            <span class="tlt">{{ r.ew }}</span>
          </div>
        </div>
      </div>
      <div v-else-if="b.type === 'options'" :class="cx('options', b.planned && 'planned')">
        <div v-if="b.head" class="ohead">{{ b.head }}</div>
        <template v-for="x in b.items" :key="x.label">
          <span v-if="x.seats" :class="cx('opt seats', x.on && 'on')" :data-act="b.act" :data-value="x.value || x.label" :data-tip="x.label" :aria-label="x.label">
            <span class="dia"><i v-for="s in ['N', 'E', 'S', 'W']" :key="s" :class="cx(s.toLowerCase(), x.seats.includes(s) && 'in')">{{ s }}</i></span>
          </span>
          <span v-else :class="cx('opt', x.on && 'on')" :data-act="b.act" :data-value="x.value || x.label">{{ x.label }}</span>
        </template>
        <div v-if="b.note" class="onote">{{ b.note }}</div>
      </div>
      <div v-else-if="b.type === 'buttons'" class="pbuttons">
        <span v-for="x in b.items" :key="x.id" :class="`btn ${x.style || 'plain'}`" data-act="action" :data-id="x.id">{{ x.label }}</span>
      </div>
      <PollBlock v-else-if="POLL_BLOCKS.has(b.type)" :b="b" />
      <div v-else />
    </template>
  </div>
</template>

<script setup>
import { box } from '../core/index.js'
import AuctionGrid from './AuctionGrid.vue'
import BiddingBox from './BiddingBox.vue'
import PollBlock from './PollBlock.vue'
import SuitText from './SuitText.js'
const POLL_BLOCKS = new Set(['pollq', 'answered', 'cardpick', 'answerbox', 'planform', 'tally', 'plantally'])
defineProps({ panel: { type: Object, required: true } })
const cx = (...p) => p.filter(Boolean).join(' ')
</script>
