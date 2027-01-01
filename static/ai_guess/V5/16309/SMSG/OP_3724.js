window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_3724", {
  opcode: "OP_3724",
  guessedName: "SMSG_GM_TICKET_STATUS_UPDATE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["StatusInt", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_GM_TICKET_STATUS_UPDATE [3724 / 0x0E8C] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
