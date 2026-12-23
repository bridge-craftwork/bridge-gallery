<template>
  <div v-if="b.type === 'pollq'" :class="cx('pollq', b.compact && 'compact')">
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
  <div v-else-if="b.type === 'planform'" :class="cx('planform', b.done && 'done', b.strip && 'strip')">
    <div class="psec pgoal">
      <span class="pnum">1</span>
      <span class="plbl">{{ b.goalHead }}: {{ b.goalPre }}</span>
      <span class="stepper">
        <span class="sbtn" :data-act="b.done ? null : 'plan'" :data-value="b.done ? null : 'goal-'" aria-label="Lower the goal">−</span>
        <span class="sval">{{ b.goal }}</span>
        <span class="sbtn" :data-act="b.done ? null : 'plan'" :data-value="b.done ? null : 'goal+'" aria-label="Raise the goal">+</span>
      </span>
      <span class="plbl">{{ b.goalPost }}</span>
    </div>
    <div class="psec pcounts">
      <div class="ph">
        <span class="pnum">2</span>
        <span class="phx">{{ b.count }}</span>
      </div>
      <div class="pgrid">
        <div v-for="c in b.cols" :key="c.s" class="pcell">
          <span :class="cx('psym', c.red && 'red')">{{ c.symbol }}</span>
          <span class="stepper">
            <span class="sbtn" :data-act="b.done ? null : 'plan'" :data-value="b.done ? null : `${c.s}-`">−</span>
            <span class="sval">{{ c.n }}</span>
            <span class="sbtn" :data-act="b.done ? null : 'plan'" :data-value="b.done ? null : `${c.s}+`">+</span>
          </span>
        </div>
      </div>
      <div class="ptotal">Total <b>{{ b.total }}</b></div>
    </div>
    <div class="psec ptechs">
      <div class="ph">
        <span class="pnum">3</span>
        <span class="phx">{{ b.develop }}</span>
        <span v-if="b.hint" class="phint">{{ b.hint }}</span>
      </div>
      <div class="ptgrid">
        <template v-for="t in b.techs" :key="t.name">
          <span class="tname">{{ t.name }}</span>
          <span v-for="x in t.suits" :key="x.s" :class="cx('tsuit', x.red && 'red', x.on && 'on')" :data-act="b.done ? null : 'plan'" :data-value="b.done ? null : `tech:${t.name}:${x.s}`">{{ x.symbol }}</span>
        </template>
      </div>
    </div>
    <div v-if="b.trumps" class="psec ptrumps">
      <span class="pnum">4</span>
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
</script>
