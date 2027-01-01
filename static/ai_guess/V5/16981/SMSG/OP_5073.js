window.WPP_AI_GUESS.register("V5", "16981", "SMSG", "OP_5073", {
  opcode: "OP_5073",
  guessedName: "SMSG_PET_ACTION_SOUND",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["GUID", fg_9.formatted]); off = fg_9.offset;
    if (off + 4 > bytes.length) return null;
    fields.push(["Sound ID", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_PET_ACTION_SOUND [5073 / 0x13D1] (V5 / Build 16981 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
