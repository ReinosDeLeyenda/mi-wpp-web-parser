window.WPP_AI_GUESS.register("V5", "16016", "CMSG", "OP_1433", {
  opcode: "OP_1433",
  guessedName: "CMSG_GM_TICKET_UPDATE_TEXT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    let sEnd_8 = off; while (sEnd_8 < bytes.length && bytes[sEnd_8] !== 0) sEnd_8++;
    if (sEnd_9 >= bytes.length) return null;
    fields.push(["New Ticket Text", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_10))]); off = sEnd_10 + 1;
    return {
      title: "CMSG_GM_TICKET_UPDATE_TEXT [1433 / 0x0599] (V5 / Build 16016 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
