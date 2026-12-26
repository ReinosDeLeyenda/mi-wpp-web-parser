window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2192", {
  opcode: "OP_2192",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_2192", hex: "0x0890",
    match: function(op, build, dir) {
      return String(build) === "16057" && dir === "SMSG" && (op === "OP_2192" || op === "2192" || op === "0x0890");
    },
    parse: function(ctx) {
      const r = ctx.reader, rows = [];
      rows.push(["Caster GUID", r.readPackedGuid().str], ["Target GUID", r.readPackedGuid().str], ["Spell ID", r.readUint32()]);
      if (r.remaining() >= 12) rows.push(["Param 1 (Uint32)", r.readUint32()], ["Param 2 (Uint64)", r.readUint64().toString()]);
      if (r.remaining() === 4) rows.push(["Server Trailer", "0x" + r.readUint32().toString(16).toUpperCase().padStart(8, "0")]);
      else if (r.remaining() > 0) rows.push(["Extra Bytes", r.readBytesHex(r.remaining())]);
      return { title: "OP_2192 [0x0890 - Spell Event] (V5 / Build 16057)", rows };
    }
  });
})();

});
