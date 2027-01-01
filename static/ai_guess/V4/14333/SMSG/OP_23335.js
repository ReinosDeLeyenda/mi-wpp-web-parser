window.WPP_AI_GUESS.register("V4", "14333", "SMSG", "OP_23335", {
  opcode: "OP_23335",
  guessedName: "SMSG_BATTLEGROUND_PLAYER_JOINED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["GUID", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "SMSG_BATTLEGROUND_PLAYER_JOINED [23335 / 0x5B27] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
