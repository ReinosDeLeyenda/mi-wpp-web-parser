window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2060", {
  opcode: "OP_2060",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_2060", hex: "0x080C",
    match: (op, b, d) => String(b) === "16057" && d === "SMSG" && (op === "OP_2060" || op === "2060" || op === "0x080C"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [];
      rows.push(["Entry ID (Uint32)", r.readUint32()], ["Scale / Value (Float)", r.readFloat().toFixed(4)]);
      if (r.remaining() > 4) {
        const bodyLen = r.remaining() - 4;
        rows.push(["Template Data (" + bodyLen + "B)", r.readBytesHex(bodyLen)]);
      }
      if (r.remaining() === 4) rows.push(["Server Trailer", "0x" + r.readUint32().toString(16).toUpperCase().padStart(8, "0")]);
      return { title: "OP_2060 [0x080C - SMSG GameObject Query Resp] (V5 / Build 16057)", rows };
    }
  });
})();

});
