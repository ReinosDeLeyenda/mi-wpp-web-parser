window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_183", {
  opcode: "OP_183",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "CMSG", opcode: "OP_183", hex: "0x00B7",
    match: (op, b, d) => String(b) === "16057" && d === "CMSG" && (op === "OP_183" || op === "183" || op === "0x00B7"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [];
      rows.push(["X", r.readFloat().toFixed(4)], ["Y", r.readFloat().toFixed(4)], ["Uint32 / Timestamp", r.readUint32()], ["Z", r.readFloat().toFixed(4)]);
      if (r.remaining() > 0) rows.push(["Bitpacked Move Data (" + r.remaining() + "B)", r.readBytesHex(r.remaining())]);
      return { title: "OP_183 [0x00B7 - CMSG Movement Update] (V5 / Build 16057)", rows };
    }
  });
})();

});
