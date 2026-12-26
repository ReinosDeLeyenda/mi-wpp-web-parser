window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2671", {
  opcode: "OP_2671",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_2671", hex: "0x0A6F",
    match: function(op, build, dir) {
      return String(build) === "16057" && dir === "SMSG" && (op === "OP_2671" || op === "2671" || op === "0x0A6F");
    },
    parse: function(ctx) {
      const r = ctx.reader, rows = [];
      rows.push(["Bitpacked Header (16B)", r.readBytesHex(Math.min(16, r.remaining()))]);
      if (r.remaining() >= 12) rows.push(["Float 1", r.readFloat().toFixed(4)], ["Float 2", r.readFloat().toFixed(4)], ["Float 3", r.readFloat().toFixed(4)]);
      if (r.remaining() > 0) rows.push(["Remaining Payload", r.readBytesHex(r.remaining())]);
      return { title: "OP_2671 [0x0A6F - Bitpacked Movement/Spline] (V5 / Build 16057)", rows };
    }
  });
})();

});
