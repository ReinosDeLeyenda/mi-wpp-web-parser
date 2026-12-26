window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2450", {
  opcode: "OP_2450",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_2450", hex: "0x0992",
    match: function(op, build, dir) {
      return String(build) === "16057" && dir === "SMSG" && (op === "OP_2450" || op === "2450" || op === "0x0992");
    },
    parse: function(ctx) {
      const r = ctx.reader, rows = [];
      rows.push(["Header Bytes (4B)", r.readBytesHex(4)], ["Count / Flags (Uint32)", r.readUint32()]);
      if (r.remaining() >= 2) rows.push(["Unit GUID", r.readPackedGuid().str]);
      if (r.remaining() === 4) rows.push(["Server Trailer", "0x" + r.readUint32().toString(16).toUpperCase().padStart(8, "0")]);
      else if (r.remaining() > 0) rows.push(["Extra Bytes", r.readBytesHex(r.remaining())]);
      return { title: "OP_2450 [0x0992 - Unit Pair Update] (V5 / Build 16057)", rows };
    }
  });
})();

});
