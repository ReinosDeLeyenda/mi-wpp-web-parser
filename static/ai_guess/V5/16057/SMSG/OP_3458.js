window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3458", {
  opcode: "OP_3458",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_3458", hex: "0x0D82",
    match: function(op, build, dir) {
      return String(build) === "16057" && dir === "SMSG" && (op === "OP_3458" || op === "3458" || op === "0x0D82");
    },
    parse: function(ctx) {
      const r = ctx.reader, rows = [];
      const first = r.readUint8();
      r.seek(0);
      if (first === 0xFF && r.remaining() >= 8) {
        rows.push(["Unit GUID", r.readPackedGuid().str], ["Status Byte", r.readUint8()]);
      } else {
        rows.push(["Spell / Status ID", r.readUint32()], ["Unit GUID", r.readPackedGuid().str]);
        if (r.remaining() >= 1) rows.push(["Result Byte", r.readUint8()]);
      }
      if (r.remaining() === 4) rows.push(["Server Trailer", "0x" + r.readUint32().toString(16).toUpperCase().padStart(8, "0")]);
      else if (r.remaining() > 0) rows.push(["Extra Bytes", r.readBytesHex(r.remaining())]);
      return { title: "OP_3458 [0x0D82 - Unit Spell Result] (V5 / Build 16057)", rows };
    }
  });
})();

});
