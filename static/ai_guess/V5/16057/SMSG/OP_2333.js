window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2333", {
  opcode: "OP_2333",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_2333", hex: "0x091D",
    match: (op, b, d) => String(b) === "16057" && d === "SMSG" && (op === "OP_2333" || op === "2333" || op === "0x091D"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [];
      const flags = r.readUint8();
      rows.push(["Channel Flags", "0x" + flags.toString(16).toUpperCase()]);
      if (flags !== 0 && r.remaining() > 8) {
        rows.push(["Channel Name", r.readCString()]);
        if (r.remaining() >= 9) rows.push(["Channel ID", r.readUint32()], ["Extra / Trailer", r.readBytesHex(r.remaining())]);
      } else if (r.remaining() > 0) {
        rows.push(["Channel / Player Data", r.readBytesHex(r.remaining())]);
      }
      return { title: "OP_2333 [0x091D - SMSG Channel Notify] (V5 / Build 16057)", rows };
    }
  });
})();

});
