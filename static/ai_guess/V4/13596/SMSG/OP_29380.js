window.WPP_AI_GUESS.register("V4", "13596", "SMSG", "OP_29380", {
  opcode: "OP_29380",
  guessedName: "SMSG_GM_TICKET_STATUS_UPDATE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["StatusInt", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_GM_TICKET_STATUS_UPDATE [29380 / 0x72C4] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
