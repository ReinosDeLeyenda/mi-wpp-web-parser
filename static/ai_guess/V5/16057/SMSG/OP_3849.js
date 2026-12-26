window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3849", {
  opcode: "OP_3849",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_3849", hex: "0x0F09",
    match: (op, b, d) => String(b) === "16057" && d === "SMSG" && (op === "OP_3849" || op === "3849" || op === "0x0F09"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [["Bitpacked Payload (9B)", r.readBytesHex(Math.min(9, r.remaining()))]];
      if (r.remaining() === 4) rows.push(["Server Trailer", "0x" + r.readUint32().toString(16).toUpperCase().padStart(8, "0")]);
      else if (r.remaining() > 0) rows.push(["Extra Bytes", r.readBytesHex(r.remaining())]);
      return { title: "OP_3849 [0x0F09 - SMSG Short Bitpacked Ack] (V5 / Build 16057)", rows };
    }
  });
})();

});
