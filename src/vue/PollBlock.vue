<template>
  <div v-if="b.type === 'pollq'" class="pollq">
    <div class="plabel">{{ b.label }}</div>
    <div class="ptext">{{ b.text }}</div>
  </div>
  <div v-else-if="b.type === 'answered'" class="answered">
    <span class="alabel">{{ b.label }}</span>
    <span :class="cx('avalue', b.red && 'red')">{{ b.text }}</span>
    <span v-if="b.change" class="btn plain" data-act="action" data-id="poll-change">{{ b.change }}</span>
  </div>
  <div v-else-if="b.type === 'cardpick'" :class="cx('cardpick', b.hand && 'hand')">
    <div v-for="r in b.rows" :key="r.s" class="cprow">
      <span :class="cx('cpsuit', r.red && 'red')">{{ r.symbol }}</span>
      <span v-for="c in r.cards" :key="c.code" :class="cx('cpc', r.red && 'red')" data-act="card" :data-card="c.code">{{ c.rank }}</span>
    </div>
  </div>
  <div v-else-if="b.type === 'answerbox'" :class="cx('answerbox', b.stack && 'stack')">
    <AnswerInput :key="b.reset || ''" :value="b.value || ''" :placeholder="b.placeholder || ''" :max="b.max || 200" :name="b.name || 'answer'" />
    <span v-for="x in b.buttons" :key="x.id" :class="`btn ${x.style || 'plain'}`" data-act="send" :data-id="x.id">{{ x.label }}</span>
  </div>
  <div v-else-if="b.type === 'planform'" :class="cx('planform', b.done && 'done')">
    <div class="pgoal">
      <div class="gline">{{ b.goalPre }} <b class="gblank">{{ goalOf(b) }}</b> {{ b.goalPost }}</div>
      <div class="gopts">
        <span v-for="g in b.goals" :key="g.n" :class="cx('gopt', g.on && 'on')" :data-act="b.done ? null : 'plan'" :data-value="b.done ? null : `goal:${g.n}`">{{ g.n }}</span>
      </div>
    </div>
    <div class="phead count">{{ b.count }}</div>
    <div class="pcounts">
      <div v-for="c in b.cols" :key="c.s" class="pcol">
        <span :class="cx('psym', c.red && 'red')">{{ c.symbol }}</span>
        <span class="pstep" :data-act="b.done ? null : 'plan'" :data-value="b.done ? null : `${c.s}+`">▲</span>
        <span class="pn">{{ c.n }}</span>
        <span class="pstep" :data-act="b.done ? null : 'plan'" :data-value="b.done ? null : `${c.s}-`">▼</span>
      </div>
      <div class="pcol total">
        <span class="psym">Total</span>
        <span class="pn">{{ b.total }}</span>
      </div>
    </div>
    <div class="phead develop">{{ b.develop }}</div>
    <div class="ptechs">
      <div v-for="t in b.techs" :key="t.name" class="ptech">
        <span class="tname">{{ t.name }}</span>
        <span class="tsuits">
          <span v-for="s in t.suits" :key="s.s" :class="cx('tsuit', s.red && 'red', s.on && 'on')" :data-act="b.done ? null : 'plan'" :data-value="b.done ? null : `tech:${t.name}:${s.s}`">{{ s.symbol }}</span>
        </span>
      </div>
    </div>
    <div v-if="b.trumps" class="ptrumps">
      <span class="tq">Draw trumps first?</span>
      <span v-for="t in b.trumps" :key="t.v" :class="cx('gopt', t.on && 'on')" :data-act="b.done ? null : 'plan'" :data-value="b.done ? null : `trumps:${t.v}`">{{ t.label }}</span>
    </div>
    <div v-if="b.notes" class="pnotes">{{ b.notes }}</div>
  </div>
  <div v-else-if="b.type === 'tally'" class="tally">
    <div class="thead">
      <b>{{ b.head }}</b>
      <span class="tsub">{{ b.sub }}</span>
    </div>
    <div v-if="b.none" class="tnone">{{ b.none }}</div>
    <div v-for="r in b.rows" :key="r.key" :class="cx('trow', r.top && 'top')">
      <span :class="cx('tlabel', r.red && 'red')">{{ r.label }}</span>
      <span class="tbar"><span class="tfill" :style="{ width: `${r.pct}%` }" /></span>
      <span class="tcount">{{ r.count }}</span>
      <span v-if="r.names" class="tnames">{{ r.names }}</span>
    </div>
    <div v-if="b.waiting" class="twait">Not yet: {{ b.waiting }}</div>
  </div>
  <div v-else-if="b.type === 'plantally'" class="tally plantally">
    <div class="thead">
      <b>{{ b.head }}</b>
      <span class="tsub">{{ b.sub }}</span>
    </div>
    <div v-if="b.none" class="tnone">{{ b.none }}</div>
    <div class="ptgoal">
      <span class="ptl">{{ b.goalPre }} … {{ b.goalPost }}</span>
      <span v-for="v in b.goal" :key="v.n" :class="cx('ptv', v.top && 'top')">{{ v.n }}<i>×{{ v.count }}</i></span>
    </div>
    <div class="phead count">{{ b.count }}</div>
    <div class="ptcols">
      <div v-for="c in b.cols" :key="c.s" class="ptcol">
        <span :class="cx('psym', c.red && 'red')">{{ c.symbol }}</span>
        <span v-for="v in c.values" :key="v.n" :class="cx('ptv', v.top && 'top')">{{ v.n }}<i>×{{ v.count }}</i></span>
      </div>
      <div class="ptcol total">
        <span class="psym">Total</span>
        <span v-for="v in b.total" :key="v.n" :class="cx('ptv', v.top && 'top')">{{ v.n }}<i>×{{ v.count }}</i></span>
      </div>
    </div>
    <div class="phead develop">{{ b.develop }}</div>
    <div v-for="r in b.tech" :key="r.key" :class="cx('trow', r.top && 'top')">
      <span :class="cx('tlabel', r.red && 'red')">{{ r.label }}</span>
      <span class="tbar"><span class="tfill" :style="{ width: `${r.pct}%` }" /></span>
      <span class="tcount">{{ r.count }}</span>
      <span v-if="r.names" class="tnames">{{ r.names }}</span>
    </div>
    <div v-if="b.trumps && b.trumps.length" class="ptgoal">
      <span class="ptl">Draw trumps first?</span>
      <span v-for="v in b.trumps" :key="v.n" :class="cx('ptv', v.top && 'top')">{{ v.n }}<i>×{{ v.count }}</i></span>
    </div>
    <div v-if="b.notes.length" class="phead notes">Notes</div>
    <div v-for="r in b.notes" :key="r.key" class="ptnote">
      <span class="ntext">{{ r.text }}</span>
      <span v-if="r.names" class="tnames">{{ r.names }}</span>
    </div>
    <div v-if="b.waiting" class="twait">Not yet: {{ b.waiting }}</div>
  </div>
</template>

<script setup>
// A poll's panel blocks (src/core/poll.js): the question, the ways to answer,
// and the answers tallied. The twin of renderPollBlock in src/js/index.js.
import AnswerInput from './AnswerInput.vue'
defineProps({ b: { type: Object, required: true } })
const cx = (...p) => p.filter(Boolean).join(' ') || null
const goalOf = (b) => (b.goals.find((g) => g.on) || { n: '__' }).n
</script>
