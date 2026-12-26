window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2235", {
  opcode: "OP_2235",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_2235", hex: "0x08BB",
    match: function(op, build, dir) {
      return String(build) === "16057" && dir === "SMSG" && (op === "OP_2235" || op === "2235" || op === "0x08BB");
    },
    parse: function(ctx) {
      const r = ctx.reader, rows = [];
      rows.push(["Flag / Status", r.readUint8()]);
      if (r.remaining() === 4) rows.push(["Server Trailer", "0x" + r.readUint32().toString(16).toUpperCase().padStart(8, "0")]);
      else if (r.remaining() > 0) rows.push(["Extra Bytes", r.readBytesHex(r.remaining())]);
      return { title: "OP_2235 [0x08BB - State Flag] (V5 / Build 16057)", rows };
    }
  });
})();

});
