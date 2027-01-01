using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

static class Desktop {
    public static void Run(string origin){
        ApplicationConfiguration.Initialize();
        using var window=new Form {
            Text=$"ninelives   ·   {typeof(Desktop).Assembly.GetName().Version.ToString(3)}", MinimumSize=new Size(980,660),
            Size=new Size(1480,940), StartPosition=FormStartPosition.CenterScreen,
            BackColor=Color.FromArgb(9,8,10),Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath)
        };
        var view=new WebView2{Dock=DockStyle.Fill,DefaultBackgroundColor=window.BackColor};
        window.Controls.Add(view);
        window.Shown+=async (_,_)=>{
            try{
                var cache=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"ninelives","WebView");
                var env=await CoreWebView2Environment.CreateAsync(null,cache);
                await view.EnsureCoreWebView2Async(env);
                var core=view.CoreWebView2;
                core.Settings.IsStatusBarEnabled=false;
                core.Settings.AreDevToolsEnabled=false;
                core.NavigationStarting+=(_,e)=>e.Cancel=!e.Uri.StartsWith(origin+"/");
                core.NewWindowRequested+=async (_,e)=>{
                    e.Handled=true;
                    if(!e.Uri.StartsWith(origin+"/"))return;
                    using var pending=e.GetDeferral();
                    var popup=new Form{Owner=window,Icon=window.Icon,Text="ninelives",Size=new Size(1100,800),StartPosition=FormStartPosition.CenterParent};
                    var child=new WebView2{Dock=DockStyle.Fill};
                    popup.Controls.Add(child);
                    popup.Show();
                    await child.EnsureCoreWebView2Async(env);
                    child.Source=new Uri(e.Uri);
                };
                core.DownloadStarting+=(_,e)=>{
                    using var dialog=new SaveFileDialog{FileName=Path.GetFileName(e.ResultFilePath),Filter="MP3|*.mp3",DefaultExt="mp3"};
                    e.Handled=true;
                    if(dialog.ShowDialog(window)==DialogResult.OK)e.ResultFilePath=dialog.FileName;
                    else e.Cancel=true;
                };
                view.Source=new Uri(origin+"/");
            }catch(Exception err){
                MessageBox.Show("请检查 Microsoft Edge WebView2 运行时。\n"+err.Message,"ninelives");
                window.Close();
            }
        };
        Application.Run(window);
    }
}

