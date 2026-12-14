; Аппыг устгахад «компьютер асахад нээгдэх» бүртгэлийг (Electron setLoginItemSettings, нэр нь AppUserModelId) арилгана.
; Шинэ хувилбар суулгах үед хуучныг устгадаг (isUpdated) — тэр үед тохиргоог хэвээр үлдээнэ.
!macro customUnInstall
  ${ifNot} ${isUpdated}
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "mn.unit013.desktop"
  ${endIf}
!macroend
