window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2683", {
  opcode: "OP_2683",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_2683", hex: "0x0A7B",
    match: (op, b, d) => String(b) === "16057" && d === "SMSG" && (op === "OP_2683" || op === "2683" || op === "0x0A7B"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [];
      rows.push(["Timer / Value (Uint32)", r.readUint32()], ["Param (Uint32)", r.readUint32()], ["Float / Speed", r.readFloat().toFixed(4)]);
      if (r.remaining() > 0) rows.push(["Trailing (" + r.remaining() + "B)", r.readBytesHex(r.remaining())]);
      return { title: "OP_2683 [0x0A7B - SMSG World/Zone Timer] (V5 / Build 16057)", rows };
    }
  });
})();

});
