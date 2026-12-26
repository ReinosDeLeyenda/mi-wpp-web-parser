window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2496", {
  opcode: "OP_2496",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_2496", hex: "0x09C0",
    match: function(op, build, dir) {
      return String(build) === "16057" && dir === "SMSG" && (op === "OP_2496" || op === "2496" || op === "0x09C0");
    },
    parse: function(ctx) {
      const r = ctx.reader, rows = [];
      rows.push(["Caster GUID", r.readPackedGuid().str], ["Target GUID", r.readPackedGuid().str], ["Spell ID", r.readUint32()]);
      if (r.remaining() >= 8) rows.push(["Value / Flags (Uint32)", r.readUint32()], ["Value 2 (Uint32)", r.readUint32()]);
      if (r.remaining() === 4) rows.push(["Server Trailer", "0x" + r.readUint32().toString(16).toUpperCase().padStart(8, "0")]);
      else if (r.remaining() > 0) rows.push(["Extra Bytes", r.readBytesHex(r.remaining())]);
      return { title: "OP_2496 [0x09C0 - Spell State] (V5 / Build 16057)", rows };
    }
  });
})();

});
