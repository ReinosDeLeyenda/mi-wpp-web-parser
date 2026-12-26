window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_1833", {
  opcode: "OP_1833",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "CMSG", opcode: "OP_1833", hex: "0x0729",
    match: function(op, build, dir) {
      return String(build) === "16057" && dir === "CMSG" && (op === "OP_1833" || op === "1833" || op === "0x0729");
    },
    parse: function(ctx) {
      const r = ctx.reader, rows = [];
      rows.push(["Counter / Sync ID", r.readUint32()]);
      if (r.remaining() >= 4) rows.push(["Client Ticks (Uint32)", r.readUint32()]);
      if (r.remaining() > 0) rows.push(["Extra Bytes", r.readBytesHex(r.remaining())]);
      return { title: "OP_1833 [0x0729 - CMSG Time Sync Resp] (V5 / Build 16057)", rows };
    }
  });
})();

});
