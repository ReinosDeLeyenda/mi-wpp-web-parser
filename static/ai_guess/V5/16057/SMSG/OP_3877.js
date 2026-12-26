window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3877", {
  opcode: "OP_3877",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_3877", hex: "0x0F25",
    match: (op, b, d) => String(b) === "16057" && d === "SMSG" && (op === "OP_3877" || op === "3877" || op === "0x0F25"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [["Header / Flags (3B)", r.readBytesHex(3)], ["Entry / ID (Uint32)", r.readUint32()], ["Value (Uint32)", r.readUint32()]];
      if (r.remaining() === 4) rows.push(["Server Trailer", "0x" + r.readUint32().toString(16).toUpperCase().padStart(8, "0")]);
      return { title: "OP_3877 [0x0F25 - SMSG State/Query Resp] (V5 / Build 16057)", rows };
    }
  });
})();

});
