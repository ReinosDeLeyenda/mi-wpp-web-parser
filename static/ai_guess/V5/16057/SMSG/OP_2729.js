window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2729", {
  opcode: "OP_2729",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_2729", hex: "0x0AA9",
    match: function(op, build, dir) {
      return String(build) === "16057" && dir === "SMSG" && (op === "OP_2729" || op === "2729" || op === "0x0AA9");
    },
    parse: function(ctx) {
      const r = ctx.reader, rows = [];
      rows.push(["Sync / Counter ID", r.readUint32()]);
      if (r.remaining() === 4) rows.push(["Server Trailer", "0x" + r.readUint32().toString(16).toUpperCase().padStart(8, "0")]);
      else if (r.remaining() > 0) rows.push(["Extra Bytes", r.readBytesHex(r.remaining())]);
      return { title: "OP_2729 [0x0AA9 - Sync / Counter] (V5 / Build 16057)", rows };
    }
  });
})();

});
